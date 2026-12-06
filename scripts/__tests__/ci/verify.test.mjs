/**
 * @module scripts/__tests__/ci/verify
 *
 * `pnpm verify` is only worth its name if it runs what CI runs. The workflow is
 * the source of truth, so this test reads the job ids out of it and fails when
 * one has neither a step nor a stated reason for being unreproducible offline.
 */

import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { CANNOT_RUN_LOCALLY, STEPS, stepsFor } from "../../ci/verify/_steps.data.mjs";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const workflow = readFileSync(`${root}/.github/workflows/ci.yml`, "utf8");

/** The job ids under `jobs:`, and nothing from the trigger block. */
function jobIds() {
  const block = workflow.slice(workflow.indexOf("\njobs:"));
  const ids = [...block.matchAll(/^ {2}([a-z][a-z-]*):$/gmu)].map(([, id]) => id);

  assert.ok(ids.length >= 8, `expected the CI jobs, found ${ids.join(", ")}`);

  return ids;
}

test("every CI job has a step, or a stated reason why it cannot run offline", () => {
  const covered = new Set([...STEPS.map((step) => step.job), ...CANNOT_RUN_LOCALLY.map((entry) => entry.job)]);
  const missing = jobIds().filter((id) => !covered.has(id));

  assert.deepEqual(missing, [], "add a step to scripts/ci/verify/_steps.data.mjs, or say why it cannot run locally");
});

test("a stated reason is a reason", () => {
  for (const entry of CANNOT_RUN_LOCALLY) {
    assert.ok(entry.reason.length > 30, `${entry.job} needs a reason a reader can act on`);
  }
});

test("every path a step names exists", () => {
  const paths = STEPS.flatMap((step) => step.command.filter((part) => /\.(?:mjs|js|json)$/u.test(part)));

  assert.ok(paths.length >= 5, "the steps name the scripts they run");

  const missing = paths.filter((file) => {
    try {
      return readFileSync(`${root}/${file.replace(/^\.\//u, "")}`, "utf8").length === 0;
    } catch {
      return true;
    }
  });

  assert.deepEqual(missing, [], "a step that names a script which moved is a step that silently stops running");
});

test("the fast mode leaves the coverage gate out, and the full mode does not", () => {
  assert.equal(
    stepsFor().some((step) => step.job === "coverage"),
    false,
    "the coverage gate is the slow one",
  );
  assert.equal(
    stepsFor({ full: true }).some((step) => step.job === "coverage"),
    true,
    "and --full is what asks for it",
  );
});
