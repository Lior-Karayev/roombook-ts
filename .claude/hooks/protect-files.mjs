// PreToolUse hook: block edits to protected files.
// Claude Code sends the tool call as JSON on stdin. Exit 2 blocks the call and shows stderr to
// Claude as the reason. Exit 0 lets it through. Anything unexpected also exits 2 (fail closed).
import { readFileSync } from "node:fs";
import path from "node:path";

// Add your own: e.g. "docs/arena/core-rules.md" (the arena's fixed rules).
const PROTECTED_FILES = [".env"];
const PROTECTED_DIRS_JSON = ["data"]; // data/*.json is runtime data (ADR 0001)

let event;
try {
  event = JSON.parse(readFileSync(0, "utf8"));
} catch {
  console.error("Blocked: the protect-files hook could not read the tool call.");
  process.exit(2);
}
const raw = event?.tool_input?.file_path ?? "";
if (!raw) process.exit(0);
const p = raw.replaceAll("\\", "/"); // Windows paths use backslashes
const name = path.posix.basename(p);
const dir = path.posix.basename(path.posix.dirname(p));

if (PROTECTED_FILES.includes(name) || name.startsWith(".env.")) {
  console.error(`Blocked: ${raw} holds secrets and must not be edited by the agent.`);
  process.exit(2);
}
if (PROTECTED_DIRS_JSON.includes(dir) && name.endsWith(".json")) {
  console.error(`Blocked: ${raw} is runtime data (ADR 0001). Change bookings through the CLI or tests.`);
  process.exit(2);
}
if (PROTECTED_FILES.some((f) => f.includes("/") && p.endsWith(f))) {
  console.error(`Blocked: ${raw} is protected in this project.`);
  process.exit(2);
}
process.exit(0);
