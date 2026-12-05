# 255: The release path is proven by running its steps locally, and a tag stays the only runner-level proof

- **Date**: 2026-12-05
- **Status**: accepted
- **Tags**: ci, release, dependencies, verification
- **Author**: Emiliano Pisu <pisuemiliano.1980@gmail.com>

## Context

release.yml triggers on a pushed v* tag and nothing else, so the 2026-12-05 bump of download-artifact to v8.0.2 and action-gh-release to v3.0.5 had no way to be exercised: the plan for #14 recorded that it needs a dry run of release.yml and no pull request can run a tag-triggered workflow. A sentinel tag looks like the answer until the version sync step is read: it asserts v<package.json version> equals the tag name, and v0.2.1 is already tagged and released, so any sentinel tag fails before Pack the tarball and the verify and release jobs never start. Bumping the manifest to make the sentinel valid is a release, not a test.

## Decision

The release path is proven in two layers, and neither publishes anything: the build and verify steps are executed locally on the real tree (audit gate, pnpm build, sha256sum, cdxgen SBOM, checksum verification, extraction into a scratch directory, a from-scratch frozen install, docs:build, --version and tools list), and the contract of the two actions is read at the pinned 40-hex SHA (upload-artifact v7 archives by default, download-artifact v8 decompresses by content type with digest-mismatch defaulting to error and downloads by name into path, action-gh-release v3 runs on node24 and still accepts body, files and prerelease). A tag pushed on a released version remains the only runner-level proof, so that observation is a single open step in the plan rather than a reason to rewrite a published tag or to add a dispatch trigger that never exercises the publish job.

## Consequences

Positive: the risky parts of the path (extraction layout, checksum, a from-scratch install of the packed workspace, the action contract) are covered before a tag exists, and no release is published to prove a workflow. Negative: the two action binaries themselves are never executed until a real release, and any behaviour they add beyond their documented contract is invisible until that day.

## What would end this

release.yml gains a trigger that runs build and verify without a matching manifest version, or the tag-driven path becomes reachable in a rehearsal environment.
