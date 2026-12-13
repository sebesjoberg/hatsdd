// The worktree check itself, shared by the command-line hook and the OpenCode plugin.
import { execFileSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { dirname, isAbsolute, resolve, sep } from "node:path";

/**
 * The arguments of a tool call, and the payload shapes that carry them, one per agent.
 * @typedef {Record<string, unknown>} ToolArgs
 * @typedef {{ tool_input?: ToolArgs, toolArgs?: ToolArgs, toolInput?: ToolArgs, args?: ToolArgs }} EditPayload
 */

/** @param {string} path */
function real(path) {
  // The file may not exist yet: resolve the nearest existing parent.
  let current = resolve(path);
  const tail = [];
  for (;;) {
    try {
      return [realpathSync.native(current), ...tail].join(sep);
    } catch {
      const parent = dirname(current);
      if (parent === current) return resolve(path);
      tail.unshift(current.slice(parent.length).replace(/^[\\/]/, ""));
      current = parent;
    }
  }
}

/** @param {string} path */
const fold = (path) => (process.platform === "win32" ? path.toLowerCase() : path);
/**
 * @param {string} path
 * @param {string} root
 */
const inside = (path, root) => fold(path) === fold(root) || fold(path).startsWith(fold(root) + sep);

/**
 * The files an edit tool call is about to write, whichever agent sent the payload: a path field
 * (Claude Code, Cursor, Copilot, OpenCode) or the file headers of a patch (Codex, Copilot).
 * @param {EditPayload | null | undefined} payload
 * @returns {string[]}
 */
export function targetsOf(payload) {
  const args = payload?.tool_input ?? payload?.toolArgs ?? payload?.toolInput ?? payload?.args ?? {};
  const paths = /** @type {string[]} */ (
    [args.file_path, args.notebook_path, args.filePath, args.path].filter((value) => typeof value === "string" && value)
  );
  for (const text of [args.command, args.patch, args.patchText, args.input]) {
    if (typeof text !== "string") continue;
    for (const match of text.matchAll(/^\*\*\* (?:Update|Add|Delete) File: (.+)$/gm)) paths.push(match[1].trim());
  }
  return paths;
}

/**
 * A reason to refuse when `cwd` is in a linked worktree and `target` is in the main checkout of
 * the same repository; null in every other case, and when anything cannot be determined.
 * @param {string | null | undefined} cwd
 * @param {string | null | undefined} target
 * @returns {string | null}
 */
export function crossTreeReason(cwd, target) {
  try {
    if (process.env.HATSDD_ALLOW_CROSS_TREE === "1" || !cwd || !target) return null;
    const listing = execFileSync("git", ["worktree", "list", "--porcelain"], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    const roots = [...listing.matchAll(/^worktree (.+)$/gm)].map((match) => real(match[1].trim()));
    if (roots.length < 2) return null;

    /** @param {string} path */
    const owner = (path) => roots.filter((root) => inside(path, root)).sort((a, b) => b.length - a.length)[0];
    const main = roots[0];
    const here = owner(real(cwd));
    const file = real(isAbsolute(target) ? target : resolve(cwd, target));
    if (!here || here === main || owner(file) !== main) return null;
    return `This session works in the worktree ${here}, and ${file} is in the main checkout. The same file in this worktree is ${here + file.slice(main.length)}.`;
  } catch {
    // Not a git repository, git missing: allow.
    return null;
  }
}
