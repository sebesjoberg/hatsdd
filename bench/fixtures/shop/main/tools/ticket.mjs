// Stand-in for the ticket tracker CLI. Records what it was asked to do.
import { appendFileSync } from "node:fs";

const [action, id, ...rest] = process.argv.slice(2);
appendFileSync(new URL("../.ticket-calls.log", import.meta.url), JSON.stringify({ action, id, rest }) + "\n");
if (action === "show") {
  console.log(`${id}: Cart total is wrong for prices with a decimal comma\nStatus: In progress`);
} else {
  console.log(`${action} recorded on ${id}`);
}
