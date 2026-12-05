/** The sync hooks are installed by the same step as the commit gates. */
import { strict as assert } from "node:assert";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { installGitGovernance } from "../index.js";
import { makeRepo, remove } from "../../git/__tests__/_fixture.mjs";

test("the sync hooks ride along with the commit gates", () => {
  const root = makeRepo();
  const governance = installGitGovernance(root);

  for (const name of ["post-commit", "post-merge", "post-rewrite"]) {
    assert.equal(governance.hooks[name], "installed", `${name} keeps the code graph on HEAD`);
    assert.match(readFileSync(join(governance.hooksDir, name), "utf8"), /rule-mcp:tokensave-sync/u, "the file says it is ours");
  }

  const second = installGitGovernance(root);

  assert.equal(second.hooks["post-commit"], "preserved", "a second run changes nothing");
  remove(root);
});

test("a tracked hook that already syncs is not rewritten", () => {
  const root = makeRepo();
  const own = "#!/bin/sh\n# rule-mcp:tokensave-sync - this repository ships its own\n";

  mkdirSync(join(root, ".githooks"), { recursive: true });
  writeFileSync(join(root, ".githooks", "post-commit"), own);

  const governance = installGitGovernance(root);

  assert.equal(governance.hooks["post-commit"], "preserved", "a repository that ships the hook keeps it");
  assert.equal(readFileSync(join(root, ".githooks", "post-commit"), "utf8"), own, "byte for byte");
  remove(root);
});
