# Proposal: limit-chaos-runs-for-dependabot

## Why

Every newly opened pull request starts the chaos workflow on amd64 and arm64 (spec development-release → Chaos tests, ADR 0028), Dependabot pull requests included. Most Dependabot updates are development or release tooling, GitHub Actions, icons or fonts, which cannot change what the chaos tests observe (database outage, hard kill, broken configuration). The user asked on 2026-12-18 to run the chaos tests for Dependabot pull requests only when the update can change the behaviour at container level, and to keep the label `chaos` as the manual start.

## What Changes

- The chaos workflow skips a Dependabot pull request on opening when it updates development or release tooling, GitHub Actions, icons or fonts (decided by the title prefix of `dependabot.yml` and a few branch prefixes); every other Dependabot update runs, Prisma always runs (D-01, D-02, D-05 to D-07).
- Human pull requests, the label `chaos` and the manual start behave as before.
- `dependabot.yml` gets comments that its prefixes now also decide the chaos run (D-08).
- New ADR 0030 supersedes the CI-trigger point of ADR 0028 (D-04); README, the chaos.yml header, the ADR range in `openspec/config.yaml`, `docs/ARCHITECTURE.md` and the spec links follow (D-12).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `development-release`: the requirement "Chaos tests" no longer runs every opened Dependabot pull request; a new requirement "Chaos runs for dependency updates" holds the skip rule.

## Impact

- `.github/workflows/chaos.yml` (job condition, comments), `.github/dependabot.yml` (comments only).
- Docs: README §Tests, `docs/adr/0030-…`, `docs/adr/0028-…` (status line), `docs/ARCHITECTURE.md`, `openspec/config.yaml`.
- No application code, no dependency, no change of the required checks (ADR 0018). Pull request type `ci:`, no release.
