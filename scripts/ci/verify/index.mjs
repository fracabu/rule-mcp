#!/usr/bin/env node
/**
 * @module scripts/ci/verify
 *
 * Every CI job, run locally, before the push.
 *
 * `main` went red three times in one session from gates a laptop could have run
 * in under two minutes: a stale CHANGELOG after a history rewrite, a box left
 * ragged by a width change, and a changelog entry the release job regenerates.
 * The CI jobs are the source of truth; this file is the mirror, and the test
 * beside it reads `.github/workflows/ci.yml` so a new job cannot be added
 * without either a step here or a line saying why it cannot run offline.
 *
 * `pnpm verify` runs the fast mirror. `pnpm verify:full` adds the coverage gate,
 * which is the slow one. A step that is not installed (zizmor) is skipped, not
 * failed: a missing optional tool must not read as a red repository.
 *
 * Usage:
 *   pnpm verify             # everything except the coverage gate
 *   pnpm verify:full        # everything
 */

import { spawnSync } from "node:child_process";

import { CANNOT_RUN_LOCALLY, stepsFor } from "./_steps.data.mjs";

const full = process.argv.includes("--full");
const steps = stepsFor({ full });

let failed = 0;
let skipped = 0;

for (const step of steps) {
  const started = Date.now();
  const [command, ...args] = step.command;
  const result = spawnSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const seconds = ((Date.now() - started) / 1000).toFixed(1);

  if (result.error?.code === "ENOENT" && step.optional) {
    skipped += 1;
    process.stdout.write(`-  ${step.name}: not installed, skipped\n`);
    continue;
  }

  if (result.status !== 0) {
    failed += 1;
    process.stdout.write(`x  ${step.name} (${step.job}) ${seconds}s\n`);
    const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim().split("\n").slice(-12).join("\n");

    if (output) {
      process.stdout.write(`${output.replaceAll(/^/gmu, " ".repeat(3))}\n`);
    }

    continue;
  }

  process.stdout.write(`ok ${step.name} ${seconds}s\n`);
}

if (CANNOT_RUN_LOCALLY.length > 0) {
  process.stdout.write(`\nNot reproduced locally (${full ? "full" : "fast"} mode):\n`);

  for (const entry of CANNOT_RUN_LOCALLY) {
    process.stdout.write(`-  ${entry.job}: ${entry.reason}\n`);
  }
}

process.stdout.write(`\n${steps.length - failed - skipped} passed, ${failed} failed, ${skipped} skipped\n`);
process.exit(failed === 0 ? 0 : 1);
