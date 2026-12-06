# 204: Close out plan _plan-of-plans-reference

- **Date**: 2026-11-06
- **Status**: accepted
- **Tags**: docs, closeout, plan
- **Author**: Emiliano Pisu <pisuemiliano.1980@gmail.com>

## Context

plan record docs/plans/_plan-of-plans-reference.md, "Review: can plan graph be implemented linearly?", finished with 10 closed items.

## Outcome

- F2 - Stage 3 split into 3a (umbrella) and 3b (other leaves), so rule-platform-auth (3b) depends on rule-platform-desktop (3a); stage test reads 3.1 < 3.2 and exempts CONTRACT edges (2026-10-21, 6cda42ea).
- F3 - decide toolchain additions: two toolchain plans exist (_rule-mcp-toolchain-electron.md, _rule-mcp-toolchain-tauri.md) and run in Stage 4, after stage that creates them.
- F4 - one id per node: rule-process-bmad, with Produces: rule-method. Measured 2026-11-05: rule-method appears in no plan file, and Stage 2 table names rule-process-bmad as producing rule-mcp-method.
- F5 - one format: amend ADR 146 to five lines (Status, Branch, Path, Depends on, Feeds) plus Shared files. Measured 2026-11-05: ADR 146 carries both Branch: and Path:.
- F1 - apply contract, stage by stage: 92 plans carry a ## Dependency graph section and 93 carry Depends on: / Feeds, asserted by scripts/**tests**/plans/skills-plan.test.mjs. Status wording stays F8.
- F6 - align contended-file lists (fixed in plan-of-plans.md; level-1 file must point at it).
- F7 - correct 98 to 99.
- F8 - normalize status line as each stage starts. Measured 2026-11-05: 93 of 94 plan files carry one of five values; exception is skills/README.md, index rather than plan, and plan tests exclude indexes by path.
- F9 - exempt three non-skill plans from checkbox assertion by path. Measured 2026-11-05: named file no longer exists, and only files without checkbox are two indexes tests already exempt.
- Add explicit node list per stage, so counts can be summed instead of asserted (Stage audit). Measured 2026-11-05: every stage 0a to 10 carries node table, and skills-plan.test.mjs asserts each node appears exactly once.

### Plan prose

**No, not yet.** graph is directionally sound - precedence policies are right, stage order is defensible, and total order is genuinely forced by three shared files. But it is **not executable today**: two ordering holes make two stages unsatisfiable as written, per-plan graph exists in **0 of 93 files**, and two documents define two different plan formats. Six blockers, listed by severity.

What is already correct and should not be touched:

- leaf-before-router policy and four contract edges it depends on (`rule-process#2`, `rule-process#3`, `rule-platform-desktop#3`, `rule-class-adr`); - fold of `feat/decision-models` (29 byte-identical copies, 3 diverged by 1-4 lines, 1 unique plan, 1 unique commit) - measured, correct, cheap; - merge order, which puts `guardrails-evolution` last for right reason (413 changed files, two removals); - four human gates.

| id | Severity | Finding | Evidence | Fix | Branch | | --- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------- | | F1 | **blocker** | The per-plan dependency graph does not exist: 0 of 93 plan files have a `## Dependency graph` section | section 8, M2 | apply the ADR 146 contract stage by stage (already planned, never started) | `ge` | | F2 | **blocker** | `rule-platform-auth` is in Stage 3 and consumes `rule-platform-desktop#3`, also Stage 3. The plan's own test rule says a node's dependency must be in a **strictly earlier** stage | section 8, M5 | move `rule-platform-auth` to Stage 4, or declare an explicit intra-stage order and exempt it in the test | `ge` | | F3 | **blocker** | Two skills are created in Stage 3 (`rule-toolchain-electron`, `rule-toolchain-tauri`, by `rule-platform-desktop#4`) but belong to the toolchain area, whose leaves run in Stage 1. A later stage creates nodes for an area that already closed | section 8, M6 | write their plans first and give them a stage after 3, or state that the toolchain area is not closed until Stage 3 | `ge` | | F4 | **major** | Node identity changes mid-flight: the node is `rule-process-bmad` and the resulting skill is `rule-method`. The graph uses both names, so a parser sees two nodes and a human sees one | section 8, M5 | one id per node (`rule-process-bmad`, with `Produces: rule-method`) | `ge` | | F5 | **major** | Two plan formats. ADR 146 requires `Status:` + `Depends on:` / `Feeds:` / `Shared files:`; `plan-of-plans.md` requires `Branch:` / `Path:` as well. A plan cannot satisfy both without a third amendment | section 8, M3 | add `Branch:` and `Path:` to ADR 146's line set (five lines, one contract), or derive them from the file path | `ge` | | F6 | **major** | The contended-file lists disagree: `_skills-plan.md` names 5 files, `plan-of-plans.md` names 8 (it adds `HANDOFF.md`, `docs/*`, `docs/adr/*`, `skills/rule-mcp/SKILL.md`) | section 8, M7 | one list, in `plan-of-plans.md`, referenced by the level-1 file | `feat/evolution` + `ge` | | F7 | minor | the plan said 98 unique plan paths; it is 102 across the five branches | section 8, M1 | update the count | `feat/evolution` | | F8 | minor | Status vocabulary compliance is 9 of 93. The other 84 say "plan only" or a sentence, which no test can read | section 8, M4 | normalize to the five values as each stage starts | `ge` | | F9 | minor | One plan file has no checkbox: `installer-scope-adr-policy-features.md`, which this plan declares outside the graph. A test that demands a checkbox in every plan file fails on it | section 8, M2 | exempt the three non-skill plans by path in the test, or give that file a single box | both |

**total order is real, and it is imposed by three files, not by taste:**

1. `tests/fixtures/guardrail-corpus.mjs` - every plan that adds rule appends to it. That is 60+ of 83 nodes, so corpus serializes most of catalog by construction. 2. `docs/adr/ADR.md` and ADR numbering - every plan creates two ADRs. numbers are global and allocated at merge time. 3. `tests/fixtures/census.json` and six generated docs - every plan that changes count regenerates them, and regeneration invalidates other branch's copy.

So honest answer is not "83 parallel nodes": it is **chain with three parallel windows**. windows are:

- **after Stage 0, areas are independent of each other** - toolchain, ui, styleguide, platform, meta, frontend, devops, data, backend, ai only touch their own files plus three shared ones. Inside area, leaves are independent except where section 6 of `_skills-plan.md` names cross-cutting commit. - **Stage 10's 11 routers serialize among themselves**, by design: they all write dispatcher and `router-gaps`. - **across branches, `ex` and `nyx` are independent**, and both must land before `ge` because `ge` regenerates files they touch.

Everything else is sequential. Any plan that claims "83 nodes, mostly parallel" is wrong; correct statement is "one chain, three windows, and chain is short because windows are wide".

| Stage | Declared nodes | Named in the text | Verdict | | ----- | -------------: | -----------------: | --------------------------------------------------------------------------------------------------------------- | | 0 | 5 | 4 + 2 phase refs | correct in intent, ambiguous in ids (F4) | | 1 | 12 | 6 + 2 non-existent | over-counts by the two phantom nodes (F3) | | 2 | 22 | 4 + prose | the count is right (15 styleguide + 7 process); the text does not enumerate them, so a parser cannot count them | | 3 | 6 | 9 | includes `rule-platform-agent` (removed, not a node) and the same-stage edge (F2) | | 4 | 6 | 6 | correct, including `rule-process-tdd` after `rule-platform-mobile#2` | | 5 | 7 | 7 | correct | | 6 | 4 | 4 | correct | | 7 | 8 | 8 | correct; `rule-data-sql` first inside the stage | | 8 | 8 | 9 | includes `rule-backend-security`'s contract from Stage 3 - correct edge | | 9 | 4 | 5 | includes the router, which is Stage 10 | | 10 | 11 | 16 | prose mentions leaves; the 11 routers are right |

declared count (12 + 22 + 6 + 6 + 7 + 4 + 8 + 8 + 4 + 11 = 88) plus Stage 0's 5, minus two nodes that appear in both `0` and their own stage (`rule-platform-desktop`, `rule-process`), gives 91, not 83. **stage inventory over-counts by 8.** fix is not arithmetic: each stage needs explicit list of its node ids, and test sums them.

| Check | Result | | -------------------------- | ------------------------------------------------------------------------------------------------------------------------- | | Branches behind each other | 0 for all four: no pre-merge rebase needed | | Fold correctness | `dm` = `ge` minus one commit; 29 identical copies, 3 diverged by 1-4 lines, 1 unique plan (`_decision-models.md`) | | Merge order vs edges | consistent: `ex`, `nyx` before `ge`; `dm` folded into `ge`, never merged | | Contended files | `ge∩dm` 233 (disappears with the fold), `ge∩ex` 3, `ge∩nyx` 1 | | Level-0 test feasibility | the test reads `git show <branch>:<path>`: feasible, and it is the only way to verify a node that lives on another branch | | Missing | the `Branch:`/`Path:` pair exists in no plan file today, so the level-0 test would fail on all 99 paths (F5) |

Ordered, and none of it is optional except where marked:

Every number in this review comes from one of these:

- plans' **content quality** beyond their dependency claims. That is 83 separate reviews and per-plan plans already carry their own evidence. - `origin/develop`: out of scope by decision, and it carries different track. - Whether area order (`ui, toolchain, styleguide, ...`) is optimal. It is inherited from `DEPENDENCIES.md` and nothing measured contradicts it.

Every finding was closed on `feat/guardrails`, where plans live: `3553780c` adds `tests/plans/skills-plan.test.mjs` (nine assertions, written first and seen red), `6cda42ea` applies fixes. Verified on that branch: nine assertions pass, `_corpus`, `_router-child-coverage`, `_retired-skills` and `docs-accuracy` are green, census is current, and lint is clean.

| Finding | Resolution | | ----------- | --------------------------------------------------------------- | | F1 | 92 plans gained the graph section; the test fails without it | | F2 | stages split `0a/0b`, `3a/3b`, `7a/7b`; `CONTRACT` edges exempt | | F3 | two new toolchain plans, Stage 4, index #86 and #87 | | F4 | `rule-process-bmad` plus `Produces: rule-method` | | F5 | ADR 146 amended: four lines in-branch, six cross-branch | | F6 | one contended-file list, in `plan-of-plans.md` | | F7 | 99 unique paths | | F8 | five-value status on 95 files, wording kept on `Notes:` | | F9 | the missing checkbox added; non-skill plans stay in scope | | Stage lists | a table per stage, 85 nodes, counts summed |

Not resolved, and deliberately out of scope: sync banner shifts `content[0]`, and six tests read fixed indices. Measured: they pass in detached worktree and fail in checkout after base advances by two commits.

`pnpm exec eslint bin/ packages/ scripts/__tests__/ --max-warnings 50` reports 2297 problems on `rel/v0.1.0`, of which **2013** are `unicorn/no-asterisk-prefix-in-documentation-comments`. rule fires on `/** ... */` block style every file in this repository uses, including files no session touched, so it is rule-versus-convention mismatch rather than defect introduced by change. remaining 284 problems are ordinary findings (unused variables, parameter and coercion preferences), and most are `--fix`-able.

rule is left in place on purpose. Disabling it in `eslint.config.mjs` would change documentation contract for whole repository to make one rule quiet, and gate would still be red on other 284 problems. Clearing it properly means either rewriting every JSDoc block or removing rule with recorded decision; both are repository-wide changes that need their own ADR, not side effect of closing plan.

Branch names in this review were updated on 2026-10-21, after `feat/guardrails-evolution` was renamed to `feat/guardrails` and `feat/evolution` became convergence branch.

## Decision

Fold record into this ADR and session handoff, then delete source file. full text stays in git history.

## Consequences

docs/plans/_plan-of-plans-reference.md is gone from tree; this ADR keeps what it delivered and handoff of this session names it.

## What would end this

The work this plan closed returns: a step it dismissed reopens, and this ADR no longer explains why.
