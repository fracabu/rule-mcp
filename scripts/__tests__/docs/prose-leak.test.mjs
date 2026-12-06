/**
 * @module scripts/__tests__/docs/prose-leak
 *
 * The protector cannot put back every span it masks. A nested template literal
 * after a URL is the shape that breaks it: `\\S+` swallows the closing backtick,
 * the placeholder it emitted is never restored, and the file is written with the
 * placeholder in place. The pass must refuse that file instead, which is what
 * this test pins until the protector itself is fixed (WS6-T1).
 */

import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../../fix/prose/index.mjs", import.meta.url));

test("a line the protector cannot put back is refused, not written", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "rule-mcp-prose-leak-"));
  const git = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
  // The shape that leaks: a nested template literal after a URL, where `\\S+`
  // swallows the closing backtick and the restoration never runs.
  const source =
    'const target =\n  app.kind === "electron" ? `renderer http://localhost:${ports.web}` : `web http://localhost:${ports.web}${ports.api ? `  api http://localhost:${ports.api}` : ""}`;\n';
  const file = join(dir, "targets.mjs");

  t.after(() => rmSync(dir, { recursive: true, force: true }));
  git("init", "-q", "-b", "main");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.org");
  writeFileSync(file, source);
  git("add", "targets.mjs");

  let failure;

  try {
    execFileSync(process.execPath, [SCRIPT, "--apply"], { cwd: dir, encoding: "utf8" });
    failure = null;
  } catch (error) {
    failure = `${error.stdout ?? ""}${error.stderr ?? ""}`;
  }

  assert.ok(failure, "the pass must fail when a placeholder survives");
  assert.match(failure, /leaked a fingerprint placeholder/u);
  assert.equal(readFileSync(file, "utf8"), source, "and it must leave the file byte for byte");
});
