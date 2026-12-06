# 257: A rewriter reads text only, a placeholder is not a literal, and the CI gate runs before the push

- **Date**: 2026-12-06
- **Status**: accepted
- **Tags**: prose, tooling, ci, security
- **Author**: Emiliano Pisu <pisuemiliano.1980@gmail.com>

## Context

The ASCII pass of 2026-12-05 replaced 531 typographic glyphs across the repository and took three casualties. It rewrote a `.png` and a `.gz` because the throwaway script read every tracked file as UTF-8, and the tokenizer tests went red one level away from the cause. It turned `CSC_KEY_PASSWORD="..."` placeholders into a run of hyphens, which the pre-commit secret scan reads as a literal and which blocked three commits. Replacing an arrow with `->` widened lines inside drawn boxes and left them ragged, so the box test failed after the push. Two more facts came out of the same pass: the fixer's SKIP list still named `test/` and `src/core/`, so every protection it was written for had stopped applying and it respelled the British-to-American dictionary and its wordlist; and splitting the work into scoped commits cost three resets, because `git commit` takes the whole index and the index already held another group.

## Decision

Five rules, each with a gate. (1) House prose is ASCII: skills/rule-process-ai/references/fingerprint.md stays the table of banned characters, and it keeps the glyphs on purpose. (2) A rewriter reads text only: scripts/fix/prose filters on a text-extension predicate derived from the same list it globs, and its SKIP list names the inputs it must never touch - the fingerprint dictionary, its tests, the British wordlist, the corpora and the reference table - by their current paths, with a test that fails when a tracked glob names a binary extension and another that decodes every file the pass may read as strict UTF-8. (3) The pass aligns boxes under `--boxes` without substituting a glyph, because the two jobs have different review costs. (4) A value that stands for a secret is written `<your-password>` or as a run of dots; a dash run, a digit run or a hyphenated sentence reads as a literal to the scan, measured on twelve candidate lines. (5) Two commands close the loop before the push: `pnpm verify` runs every CI job a laptop can run, with a test that reads .github/workflows/ci.yml and fails when a job has neither a step nor a stated reason, and `scripts/ci/commit-scopes` stages one group at a time, refuses an index that already holds another, and checks after the commit that the commit held exactly the paths it named.

## Consequences

Positive: three of the failures this pass produced are now gates rather than memories, and the two that were invisible (the stale SKIP paths, the whole-index commit) have a test each. verify catches a stale CHANGELOG and a ragged box in about thirty-five seconds, which is what the two CI-only failures cost in pushes. Negative: the pass carries two lists that must stay honest (the extension predicate and SKIP), and a new fixture with a banned character in it has to be written as an escape or added to SKIP. verify is a mirror, not the CI: secrets and commit-lint are named as unreproducible and the test only proves they are named.

## What would end this

A rewriter can prove it will not touch a binary from the file itself rather than from its extension, or the CI runs the same commands a developer runs so a mirror stops being necessary.

## Alternatives Considered

1. Guard only the throwaway script and leave the repository tools alone (rejected: the stale SKIP list showed the tools were one layout change away from the same damage)
1. Allowlist the dash run in the secret scan instead of changing the placeholder (rejected: the allowlist grows with every shape, and a dash run still reads as a credential to a human)
1. Rely on the CI gates and skip the local mirror (rejected: three of this session's failures were only visible after a push, which is the cost WS5-T2 was opened against)
1. Let the fixer do everything and accept 225 spelling changes inside a glyph commit (rejected: the review cannot tell which change caused which failure, which is how the box problem reached main)
