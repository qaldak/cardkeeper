# Decisions: limit-chaos-runs-for-dependabot

Every decision of this change, with its origin and what it affects. Significant ones also get an ADR in `docs/adr/` (phase 3).

## D-01: A skip list by the Dependabot title prefix; everything else runs

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, requirement and round 0 in the command `/harness:deliver`)
- **Decision:** The chaos workflow skips a Dependabot pull request on opening when its title starts with `build: npm-dev:` or `build: release-tooling:`, or its branch starts with `dependabot/github_actions/`. Every other Dependabot pull request runs as before (`chore: npm:`, `build: docker:`, `build: compose:`, `build: npm-chaos:`, unknown prefixes). The label `chaos` and the manual start keep working for every pull request.
- **Rejected alternatives:** a run list by package names (a new runtime dependency would silently not be covered); package names in the condition (needs upkeep).
- **Affects:**
  - Requirements: development-release → Chaos tests: modified; new requirement for dependency updates: added (D-03)
  - ADRs and earlier decisions: ADR 0028 line 27 and D-04 of add-chaos-tests: revised (D-04 here)
  - Tests: manual checks on real pull requests (D-09)

## D-02: Icon and font updates are skipped as well

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-01)
- **Decision:** In addition to D-01, Dependabot branches starting with `dependabot/npm_and_yarn/app/iconify-json/` or `dependabot/npm_and_yarn/app/fontsource/` are skipped, although they are titled `chore: npm:` (production dependencies, app/package.json:25-26).
- **Rejected alternatives:** the title rule only (icons and fonts would keep running, against the requirement's examples); moving both packages to devDependencies (changes the release behaviour).
- **Affects:**
  - Requirements: the new requirement for dependency updates (scenario for icons/fonts)
  - Tests: manual check with an icon or font pull request

## D-03: Spec: modify "Chaos tests" and add a requirement for dependency updates

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-02)
- **Decision:** development-release → Chaos tests is MODIFIED (opened pull requests run, except the Dependabot updates of the new requirement); a new requirement "Chaos runs for dependency updates" holds the skip rule (D-01, D-02, D-05, D-06, D-07) with its scenarios. Both stay under the 500-character limit (openspec/config.yaml:38).
- **Rejected alternatives:** modifying "Chaos tests" only (does not fit the limit with the rule and its sources).
- **Affects:**
  - Requirements: development-release → Chaos tests: modified; development-release → Chaos runs for dependency updates: added

## D-04: New ADR 0030 supersedes only the CI-trigger point of ADR 0028

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-03); rule of ADR 0029 (docs/adr/0029-delivery-harness.md:19)
- **Decision:** A new ADR 0030 "Chaos runs for Dependabot updates" records D-01, D-02, D-05 to D-08 and supersedes the trigger point of ADR 0028 (line 27). ADR 0028 keeps all other points; its status line notes "CI triggers partly superseded by ADR 0030".
- **Rejected alternatives:** superseding ADR 0028 fully (would repeat its unrelated decisions); a note without a new ADR (against ADR 0029).
- **Affects:**
  - ADRs and earlier decisions: ADR 0028: partly superseded by ADR 0030; D-04 of add-chaos-tests: revised

## D-05: A Dependabot pull request is recognised by its author

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-04)
- **Decision:** The skip applies only when the pull request author is `dependabot[bot]` (`github.event.pull_request.user.login`). A human pull request with such a title still runs. A skipped Dependabot pull request stays skipped when a person reopens it; the label `chaos` and `workflow_dispatch` are the manual starts. The skip applies only to the events opened, reopened and ready for review, never to the label path.
- **Rejected alternatives:** `github.actor` (a person reopening would start a run); title or branch only (would also skip human pull requests).

## D-06: GitHub Actions updates are skipped

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-05; already in D-01)
- **Decision:** All `dependabot/github_actions/` pull requests are skipped, also when they edit chaos.yml; the required tests.yml runs the same action versions on the same pull request (tests.yml:40,43), and the label `chaos` remains.
- **Rejected alternatives:** running checkout/setup-node updates; running all Actions updates.

## D-07: Prisma updates always run

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, round 0 and answer to F-06)
- **Decision:** A Dependabot branch whose name contains `prisma` always runs, also when it is titled `build: npm-dev:`. Reason: the Prisma CLI is a devDependency but ships in the runtime image and runs the migrations at every start (app/Dockerfile:66-69); the Prisma group itself is titled `chore: npm:` (git log) and runs anyway.
- **Rejected alternatives:** dropping the exception (an ungrouped CLI update would be skipped).

## D-08: The coupling to the dependabot.yml prefixes is made visible

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-07)
- **Decision:** Each dependabot.yml entry whose prefix the chaos rule uses gets a comment that the prefix also decides the chaos run (chaos.yml); the new requirement names dependabot.yml; the condition matches the exact prefixes including the trailing colon, so `build: npm-chaos:` is not caught by `build: npm-dev:`.
- **Rejected alternatives:** no comments.

## D-09: The rule is checked by hand on real pull requests

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-08)
- **Decision:** The decision stays in the job condition of chaos.yml (no gating job, no script). The pull request of this change shows that a human pull request still runs on opening. After the merge, open Dependabot pull requests of each kind are closed and reopened to see skip and run, and the label `chaos` is added to a skipped one.
- **Rejected alternatives:** a Node script with unit tests in a gating job (an extra job and runner start on every pull request); actionlint (checks syntax only).
- **Amendment (user decision 2026-12-18, answer to F-10):** the skip and run paths are first watched on the next scheduled (weekly) Dependabot pull requests of each kind; close and reopen only for a kind that does not appear, and afterwards check that Dependabot still tracks the pull request. A skipped check shows as one skipped "Chaos tests (${{ matrix.arch }})", which is harmless because the chaos check is not required.

## D-10: A skipped run may cancel a label-started chaos run; accepted and documented

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-09)
- **Decision:** The concurrency group of chaos.yml stays as it is. A comment in chaos.yml and the manual check note that a reopened (skipped) Dependabot pull request can cancel a running chaos run started by the label; the label is added after a reopen, not before.
- **Rejected alternatives:** a group of its own for skipped runs (the skip condition would live in two places).

## D-11: The requirement names categories; exact strings live in scenarios and ADR 0030

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-11); limit of openspec/config.yaml:38
- **Decision:** The new requirement names the categories (development and release tooling, GitHub Actions, icon and font updates are skipped; Prisma always runs; label and manual start stay). The exact title prefixes and branch prefixes are named in its scenarios and in ADR 0030.
- **Rejected alternatives:** exact strings in the requirement text (does not fit the limit with its sources).

## D-12: Docs and ADR lists are updated in the same pull request

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** derived (CLAUDE.md "Keep spec and code in step"; finding F-12)
- **Decision:** The README (chaos test triggers, link to ADR 0030), the header comment of chaos.yml, the ADR range in openspec/config.yaml (0001–0030), docs/ARCHITECTURE.md (development row) and the Purpose links of development-release are updated with this change.
- **Rejected alternatives:** updating the ADR lists later.
- **Amended 2026-12-18 (verifier V-1):** ADR 0030 is added to the row "Database outage, restart, chaos tests" of `docs/ARCHITECTURE.md`, where ADR 0028 is listed, instead of the development row.

## D-13: Nuxt modules among the devDependencies are accepted as skipped

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-13)
- **Decision:** `build: npm-dev:` updates stay skipped, also for `@nuxt/eslint`, which runs in `nuxt build` (app/nuxt.config.ts:6, app/Dockerfile:46-49). A broken image build is caught by the required Docker job of tests.yml. ADR 0030 names this as a consequence.
- **Rejected alternatives:** always running `@nuxt/eslint` updates.

## Revised earlier decisions

| Earlier requirement or decision | Revised by | Reason | How it is documented |
|---|---|---|---|
| development-release → Chaos tests (every opened pull request runs) | D-01, D-03 | Dependabot updates of tooling cannot change what the chaos tests observe | MODIFIED requirement and scenario "Pull request opened" in the delta spec |
| ADR 0028, CI triggers (line 27) | D-04 | as above | new ADR 0030, ADR 0028 status "CI triggers partly superseded by ADR 0030" |
| D-04 of add-chaos-tests ("Dependabot PRs also trigger it when opened", archived challenge.md:62) | D-01 | as above | ADR 0030 and this table |
