# 254: A cooldown exclusion names a release the tree resolves, and its publish date is the expiry

- **Date**: 2026-12-05
- **Status**: accepted
- **Tags**: dependencies, security, ci, policy
- **Author**: Emiliano Pisu <pisuemiliano.1980@gmail.com>

## Context

ADR 253 allowed one minimumReleaseAgeExclude line for a patched release younger than the three-day cooldown, with the reason and the date. The 2026-12-05 sweep then had to take four releases the cooldown still held back (@opentui/core 0.9.13, prettier 3.10.2, @playwright/test 1.65.2 with its playwright and playwright-core siblings, @modelcontextprotocol/inspector 2.18.0), and it found four older entries that named releases the lockfile no longer resolves: eslint-plugin-unicorn 75/76, @modelcontextprotocol/inspector 2.9.0, globals 17.13.0 and jsdom 31.0.0. An exclusion nobody removes is a standing permission to install a publish of any age, and it hides which exceptions are still live.

## Decision

An entry in minimumReleaseAgeExclude is legitimate only while the lockfile resolves exactly that version, and each such line carries the publish date and the age in a trailing comment. The list is pruned to the versions the tree carries whenever the tree moves: an entry for a version that is gone is deleted, not kept as history. The overrides that answer an advisory stay inside the parent's major (cross-spawn 7.1.2, glob 14.0.7, minimatch 11.0.10, fast-uri 4.2.4) because the parents ask for ^7, ^13 and ^10, and a forced major would be an unsupported combination. A version that only needs the cooldown to pass is named in the list, never reached by lowering the cooldown in .npmrc.

## Consequences

Positive: the file describes the present, so a reviewer can tell a deliberate exception from sediment, and the audit gate reads a tree whose exceptions are all live. pnpm install reports the lockfile passing supply-chain policies with the four new lines in place. Negative: every taken release inside the cooldown adds two lines and a future deletion, and forgetting the deletion silently widens the permission for that package name.

## What would end this

pnpm can pin an exact version that is younger than minimum-release-age without an exclusion, or the exclusion list learns to expire by itself and the manual date comments go.

## Alternatives Considered

1. Leave the stale entries in place and annotate each with a review date, so the prudence stays visible and nothing is deleted (rejected: an annotated dead line is still a dead permission, and the tree, not the comment, decides what installs).
1. Add a test that fails when an exclusion names a version the lockfile does not resolve (rejected for this round: a real guard, but it belongs to the guardrail suite and needs its own failing-test-first change).
1. Force the majors the advisories were patched in (cross-spawn 8, glob 15) to stay on the newest line everywhere (rejected: the parents ask for ^7 and ^13, so the override would be an unsupported combination in a dev tree).
