#!/usr/bin/env node
/**
 * @module scripts/ci/commit-scopes
 *
 * Stage exactly one group of paths and commit it, or refuse.
 *
 * A session that ends with five scoped commits needs five rounds of `git add`,
 * and the round that goes wrong is the one where the index already holds
 * another group: `git commit` then takes everything staged, the message names a
 * scope the commit does not have, and fixing it costs a reset. That is what
 * happened during the ASCII pass, three times.
 *
 * The rule this enforces: **a commit holds the paths it names, and nothing
 * else.** It refuses before writing when the index already carries work outside
 * the group, and it verifies after writing that the commit touched exactly the
 * paths it was given. Both failures are cheap here and expensive after a push.
 *
 * Usage:
 *   node scripts/ci/commit-scopes/index.mjs \
 *     --message "docs(project): say what changed" \
 *     [--body "why it changed"] \
 *     --path docs/01.md --path docs/02.md
 *
 * `--staged` commits what is already staged, when the caller has done the work
 * and only wants the check.
 */

import { execFileSync } from "node:child_process";

const arguments_ = process.argv.slice(2);

/** Every value after `flag`, in order. */
function values(flag) {
  const found = [];

  for (const [index, argument] of arguments_.entries()) {
    if (argument === flag && arguments_[index + 1] && !arguments_[index + 1].startsWith("--")) {
      found.push(arguments_[index + 1]);
    }
  }

  return found;
}

const message = values("--message")[0];
const body = values("--body")[0];
const paths = values("--path");
const useStaged = arguments_.includes("--staged");

if (!message) {
  process.stderr.write("commit-scopes: --message is required\n");
  process.exit(2);
}

if (!/^\w+\([^)]+\): \S/u.test(message)) {
  process.stderr.write(`commit-scopes: the message needs type(scope): subject - got "${message}"\n`);
  process.exit(2);
}

if (paths.length === 0 && !useStaged) {
  process.stderr.write("commit-scopes: name the group with --path, or ask for --staged\n");
  process.exit(2);
}

/** One git read, trimmed. */
function git(...args) {
  return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

/** The staged paths, one per line. */
function staged() {
  return git("diff", "--cached", "--name-only").split("\n").filter(Boolean);
}

if (!useStaged) {
  const alreadyStaged = staged().filter((file) => !paths.includes(file));

  if (alreadyStaged.length > 0) {
    process.stderr.write("commit-scopes: the index holds work outside this group, so the commit would take it too:\n");

    for (const file of alreadyStaged) {
      process.stderr.write(`  ${file}\n`);
    }

    process.stderr.write("commit-scopes: unstage it (git restore --staged <path>) or add it to this group\n");
    process.exit(1);
  }

  execFileSync("git", ["add", "--", ...paths], { stdio: "inherit" });
}

const stagedNow = staged();

if (stagedNow.length === 0) {
  process.stderr.write("commit-scopes: nothing to commit after staging the group\n");
  process.exit(1);
}

const unexpected = stagedNow.filter((file) => paths.length > 0 && !paths.includes(file));

if (unexpected.length > 0) {
  process.stderr.write(`commit-scopes: these paths are staged but not part of the group:\n${unexpected.map((file) => `  ${file}\n`).join("")}`);
  process.exit(1);
}

process.stdout.write(`${stagedNow.length} path(s) staged:\n`);
process.stdout.write(`${git("diff", "--cached", "--stat")}\n`);

const commitArgs = ["commit", "-m", message];

if (body) {
  commitArgs.push("-m", body);
}

let before = "";

try {
  before = git("rev-parse", "HEAD");
} catch {
  // An unborn branch has no HEAD, and the first commit is the whole range.
}

const existed = /^[0-9a-f]{40}$/u.test(before);

execFileSync("git", commitArgs, { stdio: "inherit" });

// A post-commit hook may add a commit of its own (this repository's refreshes the
// CHANGELOG that way), so the commit just written is the first one in the range,
// not necessarily HEAD.
const created = git("log", "--format=%H", "--reverse", existed ? `${before}..HEAD` : "HEAD")
  .split("\n")
  .filter(Boolean);
const ours = created[0];

if (!ours) {
  process.stderr.write("commit-scopes: no commit was created\n");
  process.exit(1);
}

const committed = git("show", "--name-only", "--pretty=format:", ours).split("\n").filter(Boolean);

if (committed.some((file) => !stagedNow.includes(file))) {
  process.stderr.write("commit-scopes: the commit touched a path the group did not name\n");
  process.exit(1);
}

const extra = created.length - 1;

process.stdout.write(`committed ${committed.length} path(s)${extra > 0 ? `, and a hook added ${extra} more` : ""}\n`);
