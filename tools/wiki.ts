// Builds the GitHub wiki from docs/. The wiki is flat (no folders) and links to pages by name,
// so each page gets a flat name and its links are rewritten. docs/ stays the source of truth:
// edit there, and the wiki workflow publishes.
//
//   node tools/wiki.ts <output folder>
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(import.meta.dirname, "..");
const docs = join(root, "docs");
const REPO_URL = "https://github.com/sebesjoberg/hatsdd";

/** docs/README.md is the wiki's Home; docs/playbooks/spec.md is Playbook-spec; docs/hats.md is Hats. */
export function pageName(docPath: string): string {
  const parts = docPath.replace(/\.md$/, "").split("/");
  if (docPath === "README.md") return "Home";
  const last = parts.at(-1) ?? "";
  if (parts[0] === "playbooks") return `Playbook-${last}`;
  return last.charAt(0).toUpperCase() + last.slice(1);
}

/**
 * Rewrites the Markdown links of one page: a link to another docs page becomes a wiki page name,
 * and a link to anything else in the repository becomes a link to that file on GitHub.
 */
export function rewriteLinks(text: string, docPath: string, pages: ReadonlySet<string>): string {
  return text.replace(/\]\(([^)\s]+)\)/g, (whole: string, target: string) => {
    if (/^[a-z]+:|^#/.test(target)) return whole;
    const [path = "", anchor] = target.split("#");
    const suffix = anchor ? `#${anchor}` : "";
    // Resolve relative to the page, as a path inside the repository.
    const inRepo = posix.normalize(posix.join("docs", posix.dirname(docPath), path));
    if (inRepo.startsWith("docs/") && pages.has(inRepo.slice("docs/".length))) {
      return `](${pageName(inRepo.slice("docs/".length))}${suffix})`;
    }
    const kind = path.endsWith("/") || !posix.basename(inRepo).includes(".") ? "tree" : "blob";
    return `](${REPO_URL}/${kind}/main/${inRepo.replace(/\/$/, "")}${suffix})`;
  });
}

function markdownFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => relative(docs, join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .toSorted();
}

function sidebar(pages: readonly string[]): string {
  const link = (docPath: string, label: string): string => `- [${label}](${pageName(docPath)})`;
  const title = (docPath: string): string => (docPath.split("/").at(-1) ?? "").replace(/\.md$/, "");
  const top = pages.filter((page) => !page.includes("/") && page !== "README.md");
  const playbooks = pages.filter((page) => page.startsWith("playbooks/"));
  return [
    "**[HatsDD](Home)**",
    "",
    ...top.map((page) => link(page, title(page).replaceAll("-", " "))),
    "",
    "**Playbooks**",
    "",
    ...playbooks.map((page) => link(page, title(page))),
    "",
    `[Repository](${REPO_URL})`,
    "",
  ].join("\n");
}

export function build(output: string): string[] {
  const pages = markdownFiles(docs);
  const known = new Set(pages);
  rmSync(output, { recursive: true, force: true });
  mkdirSync(output, { recursive: true });
  for (const page of pages) {
    const text = readFileSync(join(docs, page), "utf8");
    writeFileSync(join(output, `${pageName(page)}.md`), rewriteLinks(text, page, known));
  }
  writeFileSync(join(output, "_Sidebar.md"), sidebar(pages));
  writeFileSync(
    join(output, "_Footer.md"),
    `Generated from [docs/](${REPO_URL}/tree/main/docs). Edit there; changes made here are overwritten.\n`,
  );
  return pages.map(pageName);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const output = process.argv[2];
  if (!output) {
    console.error("usage: node tools/wiki.ts <output folder>");
    process.exit(1);
  }
  const names = build(resolve(output));
  console.log(`${names.length} pages written to ${dirname(join(resolve(output), "x"))}`);
}
