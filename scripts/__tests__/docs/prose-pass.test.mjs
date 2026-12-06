/**
 * @module scripts/__tests__/docs/prose-pass
 *
 * The prose pass rewrites the repository. Two ways it can hurt:
 *
 * - it reads a file whose bytes are not text and writes mojibake back over it,
 *   which is unrecoverable and silent until a test that depends on the file
 *   turns red; a glob is a promise about paths, not about content, so the
 *   predicate that guards the read is the thing to test;
 * - it does one job too many. A glyph whose ASCII form is wider leaves a drawn
 *   box ragged, and repairing the box must not also respell 225 words.
 */

import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { isTextPath, SKIP, TEXT_EXTENSIONS, TRACKED } from "../../fix/prose/_targets.data.mjs";

const SCRIPT = fileURLToPath(new URL("../../fix/prose/index.mjs", import.meta.url));
const root = fileURLToPath(new URL("../../..", import.meta.url));

test("a binary path is never read as text", () => {
  for (const file of ["logo.png", "table.gz", "icon.ico", "font.woff2", "guide.pdf", "dumps.har", "no-extension"]) {
    assert.equal(isTextPath(file), false, `${file} is not text`);
  }

  for (const file of ["SKILL.md", "index.mjs", "package.json", "ci.yml", "install.sh", "index.html"]) {
    assert.equal(isTextPath(file), true, `${file} is text`);
  }
});

test("no tracked glob can name a binary extension", () => {
  const binaries = TRACKED.filter((glob) => !TEXT_EXTENSIONS.has(glob.replace(/^\*/u, "")));

  assert.deepEqual(binaries, [], "widening TRACKED with a binary glob is how a rewriter corrupts a png");
});

test("every file the pass may read decodes as UTF-8", () => {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const files = execFileSync("git", ["ls-files", ...TRACKED], { cwd: root, encoding: "utf8" })
    .trim()
    .split("\n")
    .filter((file) => file && SKIP.every((pattern) => !pattern.test(file)));

  const broken = [];

  for (const file of files) {
    if (!existsSync(join(root, file))) {
      continue;
    }

    try {
      decoder.decode(readFileSync(join(root, file)));
    } catch {
      broken.push(file);
    }
  }

  assert.deepEqual(broken, [], "a file the pass would rewrite is not text");
});

/** One frame row, padded to the width the border draws. */
const row = (content, width) => `│${content.padEnd(width - 2)}│`;

/**
 * A drawn box with one row a column short, and a curly quote underneath it.
 *
 * The box characters are the Unicode frames the aligner knows; a box made of
 * `+` and `-` is prose to this pass, which is why the fixture is built here
 * rather than typed.
 */
function content() {
  const width = 12;
  const border = (left, right) => `${left}${"─".repeat(width - 2)}${right}`;

  return [border("┌", "┐"), row("ab", width), row("a", width - 1), border("└", "┘"), "", "A \u201Cquoted\u201D word.", ""].join("\n");
}

/** A repository with one file that needs both passes. */
function repository(t) {
  const dir = mkdtempSync(join(tmpdir(), "rule-mcp-prose-"));
  const git = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
  const file = join(dir, "box.md");

  t.after(() => rmSync(dir, { recursive: true, force: true }));
  git("init", "-q", "-b", "main");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.org");
  writeFileSync(file, content());
  git("add", "box.md");

  const run = (...flags) => execFileSync(process.execPath, [SCRIPT, "--apply", ...flags], { cwd: dir, encoding: "utf8" });

  return { dir, file, run };
}

test("--boxes aligns the drawing and leaves the prose alone", (t) => {
  const repo = repository(t);

  repo.run("--boxes");

  const after = readFileSync(repo.file, "utf8");

  assert.ok(after.includes("A \u201Cquoted\u201D word."), "the fingerprint substitution is off in this mode");
  assert.ok(after.includes("│a          │") || after.includes("│a         │"), "the short row is padded out to the border");
});

test("the full pass does both", (t) => {
  const repo = repository(t);

  repo.run();

  const after = readFileSync(repo.file, "utf8");

  assert.ok(after.includes('A "quoted" word.'), "the quote is substituted");
  assert.ok(after.includes("│a          │") || after.includes("│a         │"), "and the short row is padded out");
});
