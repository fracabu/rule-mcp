/**
 * @module scripts/__tests__/hooks/tokensave-sync-guards
 *
 * The guard block is written twice on purpose: once generated for projects
 * rule-mcp prepares, once hand-written in the hooks this repository runs. The
 * two copies must not drift, so the tracked files are read as text here.
 */

import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { SYNC_HOOK_GUARDS, SYNC_HOOK_MARKER } from "../../../packages/mcp/core/tokensave/_hook.js";

const HOOKS = ["post-commit", "post-merge", "post-rewrite"].map((name) => ({
  name,
  path: fileURLToPath(new URL(`../../../.githooks/${name}`, import.meta.url)),
}));

test("every tracked hook carries the same guards the generated body carries", () => {
  for (const { name, path } of HOOKS) {
    const body = readFileSync(path, "utf8");

    assert.ok(body.includes(SYNC_HOOK_MARKER), `${name} must announce itself, or the installer rewrites it`);
    assert.match(body, /RULE_MCP_HOOK_NO_SIDE_EFFECTS/u, `${name} must honor the side-effect switch`);

    for (const guard of SYNC_HOOK_GUARDS) {
      assert.ok(body.includes(guard), `${name} is missing the guard: ${guard}`);
    }
  }
});
