// hatsdd for OpenCode, 1.x and 2.x in one file.
//   1.x reads the named export: registers the playbooks, adds the working agreements to the
//       system prompt, and checks edits against the worktree guard.
//   2.x reads the default export's setup(): the same three things through its own API.
// No dependencies, so it loads without an install step.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { sessionContext } from "../../hooks/lib/context.mjs";
import { crossTreeReason, targetsOf } from "../../hooks/lib/worktree.mjs";

/**
 * @typedef {import("../../hooks/lib/worktree.mjs").ToolArgs} ToolArgs
 * @typedef {{ id: string, name: string, description?: string, path: string, content: string }} Skill
 *
 * The OpenCode 1.x configuration, as far as this file touches it. In 2.x `skills` is a list.
 * @typedef {{ skills?: { paths?: string[] } | unknown[] }} OpenCodeConfig
 *
 * The parts of the OpenCode 2.x plugin context this file uses. A 1.x context has none of them,
 * which is why setup() takes a partial one and checks before it casts.
 * @typedef {{ system?: Array<{ type?: string, text?: string } | null | undefined> }} ContextEvent
 * @typedef {{ input?: ToolArgs }} ToolEvent
 * @typedef {object} OpenCode2Context
 * @property {string} [directory]
 * @property {{ transform(fn: (draft: { add(skill: Skill): void }) => void): unknown }} skill
 * @property {{ hook(name: string, fn: (event: ContextEvent | undefined) => void): unknown }} session
 * @property {{ hook(name: string, fn: (event: ToolEvent | undefined) => void): unknown }} tool
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const skillsDir = join(root, "skills");
// OpenCode has no plugin namespace: `hatsdd:finish` is the skill `finish` there.
const agreements = sessionContext().replaceAll("hatsdd:", "");

export function readSkills() {
  /** @type {Skill[]} */
  const skills = [];
  for (const entry of readdirSync(skillsDir, { withFileTypes: true })) {
    const path = join(skillsDir, entry.name, "SKILL.md");
    if (!entry.isDirectory() || !existsSync(path)) continue;
    const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(readFileSync(path, "utf8"));
    if (!match) continue;
    // A description is either on one line or a folded block (`>-`) of indented lines.
    const folded = /^description:\s*>-?\s*\r?\n((?:[ \t]+.*\r?\n?)+)/m.exec(match[1]);
    const inline = /^description:\s*(?!>)(.+)$/m.exec(match[1]);
    const description = folded
      ? folded[1]
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
          .join(" ")
      : inline?.[1].trim();
    skills.push({ id: entry.name, name: entry.name, ...(description ? { description } : {}), path, content: match[2] });
  }
  return skills;
}

/**
 * @param {string} cwd
 * @param {ToolArgs | undefined} args
 */
function refuseCrossTree(cwd, args) {
  const reason = targetsOf({ args })
    .map((target) => crossTreeReason(cwd, target))
    .find(Boolean);
  if (reason) throw new Error(reason);
}

/** @param {{ directory?: string }} [context] */
export const HatsddPlugin = async ({ directory } = {}) => ({
  /** @param {OpenCodeConfig} config */
  config: async (config) => {
    if (Array.isArray(config.skills)) return; // 2.x shape: setup() registers the skills
    config.skills ??= {};
    config.skills.paths ??= [];
    if (!config.skills.paths.includes(skillsDir)) config.skills.paths.push(skillsDir);
  },
  /**
   * @param {unknown} _input
   * @param {{ system: string[] }} output
   */
  "experimental.chat.system.transform": async (_input, output) => {
    if (!output.system.includes(agreements)) output.system.push(agreements);
  },
  /**
   * @param {unknown} _input
   * @param {{ args?: ToolArgs } | undefined} output
   */
  "tool.execute.before": async (_input, output) => refuseCrossTree(directory ?? process.cwd(), output?.args),
});

/** @param {Partial<OpenCode2Context> | undefined} ctx */
async function setup(ctx) {
  // 1.x also calls setup(), with a context that has none of these; it is served by the export above.
  if (typeof ctx?.skill?.transform !== "function" || typeof ctx?.session?.hook !== "function") return;
  /**
   * @param {string} label
   * @param {() => unknown} action
   */
  const guarded = async (label, action) => {
    try {
      await action();
    } catch (error) {
      console.error(`[hatsdd] ${label} failed:`, error);
    }
  };
  await guarded("skill registration", () =>
    /** @type {OpenCode2Context} */ (ctx).skill.transform((draft) => {
      for (const skill of readSkills()) {
        try {
          draft.add(skill);
        } catch (error) {
          console.error(`[hatsdd] skill "${skill.id}" was rejected:`, error);
        }
      }
    }),
  );
  await guarded("context hook", () =>
    /** @type {OpenCode2Context} */ (ctx).session.hook("context", (event) => {
      if (!event?.system?.some((part) => part?.text === agreements))
        event?.system?.push({ type: "text", text: agreements });
    }),
  );
  if (typeof ctx.tool?.hook === "function") {
    await guarded("edit hook", () =>
      /** @type {OpenCode2Context} */ (ctx).tool.hook("execute.before", (event) =>
        refuseCrossTree(ctx.directory ?? process.cwd(), event?.input),
      ),
    );
  }
}

export default { id: "hatsdd", server: HatsddPlugin, setup };
