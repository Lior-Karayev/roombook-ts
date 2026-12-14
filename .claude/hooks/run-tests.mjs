// PostToolUse hook: after Claude edits a .ts file, run the test suite.
// On failure exit 2: Claude Code shows the failing output to Claude (the edit is not undone).
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

let event = {};
try {
  event = JSON.parse(readFileSync(0, "utf8"));
} catch {}
const file = event?.tool_input?.file_path ?? "";
if (!file.endsWith(".ts")) process.exit(0); // docs, specs, json: nothing to run
if (`/${file.replaceAll("\\", "/")}`.includes("/tests/")) process.exit(0); // failing tests first is the point (TDD)

const root = process.env.CLAUDE_PROJECT_DIR || event.cwd || ".";
const r = spawnSync("npx", ["vitest", "run", "--reporter=dot"], { cwd: root, encoding: "utf8", shell: true, timeout: 110000 });
if (r.status !== 0) {
  const tail = `${r.stdout ?? ""}${r.stderr ?? ""}`.trim().split("\n").slice(-40).join("\n");
  console.error(`Tests failed after this edit:\n${tail}`);
  process.exit(2);
}
process.exit(0);
