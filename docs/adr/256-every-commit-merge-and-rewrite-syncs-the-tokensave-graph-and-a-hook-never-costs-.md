# 256: Every commit, merge and rewrite syncs the tokensave graph, and a hook never costs a commit

- **Date**: 2026-12-05
- **Status**: accepted
- **Tags**: tokensave, git-hooks, dependencies, ci
- **Author**: Emiliano Pisu <pisuemiliano.1980@gmail.com>

## Context

The code graph answers every graph-shaped call, and it drifts the moment HEAD moves: .githooks/post-commit refreshed only the changelog, and post-merge and post-rewrite only landed pending ADRs, so tokensave_context, tokensave_search and tokensave_callers answered from code that had already changed. TokenSave installs its own auto-sync hooks for the terminal it was started from; a merge driver, a rebase, an amend and a commit made by another tool are invisible to it. Issue #26 asked for the sync on every commit. On this repository one incremental `tokensave sync` measures about 0.25 s, so the cost is real but small, and the in-process automatic sync carried a 120 s cap that a first full build of a large tree can exceed, leaving an index cut mid-write.

## Decision

Three hooks move with the tree: post-commit, post-merge and post-rewrite. Each carries one `tokensave_sync()` function whose three guard lines - the .tokensave directory, the binary on PATH, the sync itself - are shared verbatim with the generated body in core/tokensave/_hook.js, and a test reads both to keep them from drifting. The function runs before the changelog chain, so a chore commit - the one that ends the chain - syncs too, and a missing graph or binary returns from the function instead of exiting, so the hosting hook still does its own work. installGitGovernance writes the same three hooks into every project rule-mcp prepares, keeping a displaced hook beside ours as <name>.rule-mcp-backup and chaining it, and preserving any file that already carries the marker: this repository ships its own and must not be rewritten. The in-process sync keeps a wall clock and raises it to five minutes, because a first build is not incremental. RULE_MCP_HOOK_NO_SIDE_EFFECTS=1 switches all of it off so a test that commits spawns nothing.

## Consequences

Positive: the index describes the commit that just landed, so every graph answer is about code that exists, and the fix costs one incremental command per tree move. The guard block is written once and checked twice, so the installed body and the tracked hooks cannot diverge silently. Negative: a commit takes roughly 0.3 s longer, and a commit that triggers the changelog chain pays it twice. The shell hooks carry no timer of their own, because a portable timeout is not available on macOS without coreutils, so a tokensave binary that hangs delays the commit for as long as it hangs.

## What would end this

TokenSave grows a hook that sees every tree move, including a merge driver and a rewrite, or the sync becomes cheap enough to run on every read instead of on every write.
