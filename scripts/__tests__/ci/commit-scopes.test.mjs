/**
 * @module scripts/__tests__/ci/commit-scopes
 *
 * The helper exists because `git commit` takes the whole index: the failure it
 * prevents is a scoped commit that silently carries another group's work. So
 * the tests are about refusal - an index that already holds work outside the
 * group, a group that stages nothing, a message without a scope - and about the
 * one happy path where the commit holds exactly what it named.
 */

import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../../ci/commit-scopes/index.mjs", import.meta.url));

/** Whether the repository has a commit at all; `git log` exits 1 on an unborn branch. */
function hasCommit(repo) {
  try {
    repo.git("rev-parse", "--verify", "HEAD");

    return true;
  } catch {
    return false;
  }
}

/** A repository with two untracked files and nothing staged. */
function repository(t) {
  const dir = mkdtempSync(join(tmpdir(), "rule-mcp-commit-scopes-"));
  const git = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();

  t.after(() => rmSync(dir, { recursive: true, force: true }));
  git("init", "-q", "-b", "main");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.org");
  writeFileSync(join(dir, "one.md"), "one\n");
  writeFileSync(join(dir, "two.md"), "two\n");

  const run = (...args) => {
    const result = execFileSync(process.execPath, [SCRIPT, ...args], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

    return result;
  };

  const failure = (...args) => {
    try {
      run(...args);

      return null;
    } catch (error) {
      return `${error.stderr ?? ""}${error.message}`;
    }
  };

  return { dir, git, run, failure };
}

test("a group commits the paths it names and nothing else", (t) => {
  const repo = repository(t);

  repo.run("--message", "docs(one): add the first file", "--path", "one.md");

  assert.equal(repo.git("show", "--name-only", "--pretty=format:", "HEAD"), "one.md", "the commit holds the group");
  assert.match(repo.git("status", "--short"), /two\.md/u, "and leaves the other group in the tree");
});

test("an index that already holds other work is refused before writing", (t) => {
  const repo = repository(t);

  execFileSync("git", ["add", "two.md"], { cwd: repo.dir, stdio: "ignore" });

  const error = repo.failure("--message", "docs(one): add the first file", "--path", "one.md");

  assert.ok(error, "the helper must not commit a group while another group is staged");
  assert.match(error, /the index holds work outside this group/u);
  assert.match(error, /two\.md/u, "and it names the file");
  assert.equal(hasCommit(repo), false, "no commit was written");
});

test("a message without a scope is refused", (t) => {
  const repo = repository(t);

  const error = repo.failure("--message", "add the first file", "--path", "one.md");

  assert.match(error ?? "", /type\(scope\): subject/u);
});

test("a group that stages nothing is refused", (t) => {
  const repo = repository(t);

  repo.run("--message", "docs(one): add the first file", "--path", "one.md");

  const error = repo.failure("--message", "docs(one): say nothing new about it", "--path", "one.md");

  assert.match(error ?? "", /nothing to commit/u);
});

test("--staged commits what the caller already staged", (t) => {
  const repo = repository(t);

  execFileSync("git", ["add", "two.md"], { cwd: repo.dir, stdio: "ignore" });
  repo.run("--staged", "--message", "docs(two): add the second file");

  assert.equal(repo.git("show", "--name-only", "--pretty=format:", "HEAD"), "two.md");
});

test("a post-commit hook that adds a commit does not look like an unnamed path", (t) => {
  const repo = repository(t);
  // This repository's post-commit hook refreshes the CHANGELOG in a commit of
  // its own, so the commit just written is the first of two, not HEAD.
  const hook = join(repo.dir, ".git", "hooks", "post-commit");

  execFileSync("git", ["config", "user.name", "Test"], { cwd: repo.dir });
  execFileSync("git", ["commit", "--allow-empty", "-m", "chore(seed): start"], { cwd: repo.dir, stdio: "ignore" });
  // The `chore` guard is what stops the hook from calling itself forever; the
  // real one carries the same line.
  writeFileSync(
    hook,
    '#!/bin/sh\ncase "$(git log -1 --format=%s)" in chore*) exit 0 ;; esac\nprintf "x\\n" >> CHANGELOG.md\ngit add CHANGELOG.md\ngit commit -q --no-verify -m "chore(changelog): refresh"\n',
  );
  chmodSync(hook, 0o755);

  const output = repo.run("--message", "docs(one): add the first file", "--path", "one.md");

  assert.match(output, /and a hook added 1 more/u, "the helper reports the extra commit instead of failing on it");
  assert.match(repo.git("log", "--format=%s"), /chore\(changelog\): refresh\ndocs\(one\): add the first file\nchore\(seed\): start/u, "both commits are there");
});
