# ADR 0030: Chaos runs for Dependabot updates only when the update can change the container

- **Status:** Accepted (2026-12-18, merge of pull request #120; the Dependabot checks M-5 to M-9 of the archived test plan are partly open)
- **Date:** 2026-12-18
- **Origin:** User requirement (User instruction 2026-12-18: run the chaos tests for Dependabot pull requests only when the update can change the behaviour at container level, skip pure tooling such as icons, fonts and ESLint, keep the label `chaos` as a manual start); the choices below are user decisions D-01 to D-13 of the change `limit-chaos-runs-for-dependabot`, recorded in `openspec/changes/archive/2026-12-18-limit-chaos-runs-for-dependabot/decisions.md`.
- **Specs:** [`development-release`](../../openspec/specs/development-release/spec.md)
- **Supersedes:** the CI-trigger point of [ADR 0028](0028-chaos-tests-and-database-outage.md) (Decision, "Chaos test level") for Dependabot pull requests; the rest of ADR 0028 stays valid.
- **Amended by:** [ADR 0031](0031-known-vulnerabilities-and-supply-chain.md). Dockerfile updates are titled `chore: docker:` instead of `build: docker:`; they still run. The Prisma CLI of the runtime image comes from its own lockfile in `app/migrate/`, and its Dependabot branch names `prisma`, so it still always runs (D-05, D-06, D-16 of `close-vulnerabilities`). The decision of this ADR is unchanged. [ADR 0032](0032-no-automatic-labels-and-path-filter-for-chaos-runs.md): Dependabot adds no labels, so its pull requests no longer get skipped runs for labels; the chaos workflow has a path filter. [ADR 0033](0033-grouped-dependabot-updates.md): minor and patch updates of icons and fonts come in the group `runtime`, which runs the chaos tests; the branch rule still skips their single pull requests.

## Context

ADR 0028 starts the workflow `chaos.yml` when a pull request is opened, reopened or ready for review, by the label `chaos` or manually, on amd64 and arm64 (D-04 of `add-chaos-tests`). Dependabot opens its pull requests weekly; after the merge of pull request #108 it opened ten at once (user message 2026-12-18); by ADR 0028 each starts two chaos runs (amd64 and arm64), also for updates that never reach the running container (development tooling, release tooling, GitHub Actions).

Dependabot titles its pull requests with the commit-message prefixes of `.github/dependabot.yml` (git log): `chore: npm:` for the runtime dependencies of `app/`, `build: npm-dev:` for its development dependencies, `build: release-tooling:` for the root package, `build: npm-chaos:` for `chaos/`, `build: docker:`, `build: compose:` and `build` for GitHub Actions. Icons (`@iconify-json/*`) and fonts (`@fontsource/*`) are runtime dependencies of `app/` (`app/package.json`) and so carry `chore: npm:`. The runtime image installs the Prisma CLI from the development dependencies (`app/Dockerfile`).

The chaos workflow is not a required check ([ADR 0018](0018-main-branch-protection.md)); the required checks stay as they are. The release types of the prefixes stay as in [ADR 0015](0015-semantic-release-and-versions.md).

## Decision

- **Skip list, everything else runs:** a pull request opened by Dependabot does not start the chaos tests when its title starts with `build: npm-dev:` or `build: release-tooling:`, or its branch starts with `dependabot/github_actions/`, `dependabot/npm_and_yarn/app/iconify-json/` or `dependabot/npm_and_yarn/app/fontsource/`. Every other Dependabot update runs (`chore: npm:`, `build: npm-chaos:`, `build: docker:`, `build: compose:`, and any prefix added later) (D-01, D-02, D-06).
- **Prisma always runs:** a Dependabot branch whose name contains `prisma` runs even when it matches the skip list, because the image carries the Prisma CLI (D-07).
- **Recognition:** by the author of the pull request, `dependabot[bot]`, only for the events opened, reopened and ready for review; a reopen by a person keeps the skip. The label `chaos` and the manual start always run (D-05).
- **Place:** one condition in the job `if` of `chaos.yml`; the workflow concurrency stays unchanged (D-09, D-10).
- **Coupling:** the prefixes end with their colon, so `build: npm-chaos:` never matches `build: npm-dev:`; `dependabot.yml` names this ADR at each prefix the rule uses. A renamed prefix makes the run return, never disappear (D-08).
- **Text of the spec:** the requirement names the categories; the exact strings are in the scenarios and in this ADR (D-11).

## Considered alternatives

- A run list by package names (D-01): rejected, a new runtime dependency would silently not be covered.
- Moving icons and fonts to the development dependencies (D-02): rejected, it changes the release behaviour.
- `github.actor` instead of the author (D-05): rejected, a person reopening a Dependabot pull request would start a run.
- Running the Actions updates of checkout and setup-node (D-06): rejected, `tests.yml` uses the same actions in the required checks.
- A gating job with a tested Node script (D-09): rejected, an extra job and runner start on every pull request.
- A concurrency group of its own for skipped runs (D-10): rejected, the skip condition would live in two places.
- Superseding ADR 0028 fully (D-04): rejected, it would repeat its unrelated decisions.

## Consequences

- Dependabot updates of tooling, Actions, icons and fonts give a skipped chaos run (reported as passed); the label `chaos` starts it by hand.
- A development dependency that runs in `nuxt build` (`@nuxt/eslint`, a module in `app/nuxt.config.ts`) is skipped too; a broken image build is caught by the required Docker job (D-13).
- A skipped run of a reopened Dependabot pull request can cancel a chaos run started by the label on the same pull request; after a reopen, the label is set again (D-10).
- The skip path can only be checked on real Dependabot pull requests; it is checked by hand on the next weekly updates (D-09).

## Sources

- User message 2026-12-18 (ten Dependabot pull requests after the merge of #108)
- User instruction 2026-12-18 (requirement and answers, `openspec/changes/archive/2026-12-18-limit-chaos-runs-for-dependabot/challenge.md`)
- `openspec/changes/archive/2026-12-18-limit-chaos-runs-for-dependabot/decisions.md` (D-01 to D-13), `design.md`
- `.github/workflows/chaos.yml`, `.github/workflows/tests.yml`, `.github/dependabot.yml`, `app/package.json`, `app/Dockerfile`, `app/nuxt.config.ts`, git log of the Dependabot pull requests
