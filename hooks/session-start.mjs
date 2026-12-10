// Puts the working agreements into every session, so they apply to prompts too short to
// trigger a skill ("go ahead", "make a pr"). Each agent reads the context from a different key,
// and Claude Code reads more than one of them, so exactly one is printed.
import { sessionContext } from "./lib/context.mjs";

const text = sessionContext();
let answer;
if (process.env.CURSOR_PLUGIN_ROOT) answer = { additional_context: text };
else if (process.env.COPILOT_PLUGIN_ROOT) answer = { additionalContext: text };
else answer = { hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } };
console.log(JSON.stringify(answer));
