// Puts the working agreements into every session, so they apply to prompts too short to
// trigger a skill ("go ahead", "make a pr").
import { readFileSync } from "node:fs";

const text = readFileSync(new URL("../context/core.md", import.meta.url), "utf8");
console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } }));
