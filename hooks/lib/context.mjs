// The text every session starts with.
import { readFileSync } from "node:fs";

export function sessionContext() {
  return readFileSync(new URL("../../context/core.md", import.meta.url), "utf8");
}
