# Decisions: close-vulnerabilities

Every decision of this change, with its origin and what it affects. Significant ones also get an ADR in `docs/adr/` (phase 3).

## D-01: Scope is a fix now plus a lasting guard, without application code

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-01)
- **Decision:** The change closes today's known vulnerabilities as far as possible and adds a lasting guard for the shipped image (npm dependencies of the bundle, the Prisma CLI in `/opt/migrate`, the base image), the CI and release pipeline and the rules for dependencies. The application code is not reviewed for vulnerabilities in this change.
- **Rejected alternatives:** one-off fix only (outdated with the next advisory); including an application code review and static analysis (open-ended; static analysis would also be a scan, see D-03).
- **Affects:**
  - Requirements: `security` → new requirement on known vulnerabilities in what ships (added); further ones follow from D-05 ff.
  - ADRs and earlier decisions: new ADR (next number) for the vulnerability policy
  - Tests: manual proof per D-04

## D-02: Without a compatible fix: override where CI proves it, otherwise accept with a dated record

- **Status:** accepted; refined by D-20 (OS packages) and D-21 (review trigger, place of the list)
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-03)
- **Decision:** A vulnerable transitive package without a compatible fixed parent version is lifted with an npm `overrides` entry when lint, type check, tests, both migration runs of the Docker job and the chaos run pass with it. Where that fails or cannot reach the package (for example dependencies bundled inside the `npm` package), the vulnerability is accepted and recorded with package, advisory, whether it is reachable in what ships, and the date; the override or the record is removed when upstream ships a fix. Downgrades of Prisma or Nuxt are not done.
- **Rejected alternatives:** document only and wait (leaves fixable findings open); downgrade with `npm audit fix --force` to Prisma 6.12 / Nuxt 4.6.3 (contradicts Prisma 7 in `openspec/config.yaml` and ADR 0002 / ADR 0003).
- **Affects:**
  - Requirements: `development-release` → new or modified requirement on overrides and accepted vulnerabilities (phase 3)
  - ADRs and earlier decisions: ADR 0002, ADR 0003 kept; new ADR records the rule and the accepted list
  - Tests: existing CI jobs and chaos run prove each override; manual audit per D-04

## D-03: No lasting scans; the decision of 2026-10-21 stays

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-02 and the follow-up in round 1b)
- **Decision:** No vulnerability, image or code scan is added to CI or as a scheduled workflow. `development-release` → Working agreements ("scans are not implemented") and ADR 0021 stay unchanged. Scans are used only once, by hand, as the proof of this change (D-04). The lasting guard comes from dependency updates, pinning and limits on install scripts (decisions on F-07 to F-10).
- **Rejected alternatives:** revising the decision for dependency and image scans; revising it fully (CodeQL, SAST).
- **Affects:**
  - Requirements: `development-release` → Working agreements: kept; → Continuous integration: kept (no audit gate, F-06 dropped)
  - ADRs and earlier decisions: ADR 0021 kept; ADR 0018 kept (no new required check)
  - Tests: none added to CI

## D-04: Proof of "closed": one manual image scan plus npm audit per lockfile

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-05 and the follow-up in round 1b)
- **Decision:** The change counts as done when, once and by hand on its branch, a scan of the built image (`cardkeeper:ci`, threshold high and critical) and `npm audit --audit-level=high` in `app/`, the root and `chaos/` show no finding that is neither fixed nor recorded as accepted (D-02). The results are written into `test-plan.md`. The scanner tool is chosen in the test plan.
- **Rejected alternatives:** npm audit only (blind to OS packages and `/opt/migrate`); a check per release (lasting process, against D-03).
- **Affects:**
  - Requirements: none (proof of this change, not lasting behaviour)
  - ADRs and earlier decisions: none
  - Tests: manual checks in `test-plan.md`

## D-05: The Prisma CLI of the runtime image gets its own lockfile

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-04)
- **Decision:** The migration tooling in `/opt/migrate` is installed from a committed `package.json` and `package-lock.json` with `npm ci`, so it has integrity hashes, can carry `overrides` (D-02) and can be audited. Dependabot watches the directory with the production prefix `chore:` and groups Prisma there as in `app/`; the Prisma version must stay equal to `@prisma/client` in `app/` (to be kept in step, see design).
- **Rejected alternatives:** copying the CLI out of the build stage (dependencies picked by hand); leaving it and accepting `effect` in the image.
- **Affects:**
  - Requirements: `development-release` → Dependency updates: modified (one more npm directory); `operations` → Migrations on every start: kept
  - ADRs and earlier decisions: ADR 0016 kept (layout of the runtime stage changes, not the build principle); ADR 0030 kept (a `chore:` update runs chaos, a Prisma branch always runs)
  - Tests: Docker job (both migration runs) proves it; manual image scan (D-04)

## D-06: Base images pinned by tag and digest; Docker updates release a patch

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-07)
- **Decision:** The `FROM` lines of `app/Dockerfile` name the Node image by tag and digest, so that Dependabot opens a pull request when the image behind the tag changes. Docker updates of the Dockerfile get the prefix `chore:` (patch release), so a patched base image reaches the published image. The `postgres` image in `docker-compose.yml` stays on its tag, because Watchtower updates `db` within its tag (`operations` → Update labels for the database).
- **Rejected alternatives:** digest only with `build:` (the image is rebuilt only with the next unrelated release); leaving it.
- **Affects:**
  - Requirements: `development-release` → Dependency updates: modified ("production updates `chore:`, the others `build:`" now also counts the Dockerfile as production)
  - ADRs and earlier decisions: ADR 0015 consequences extended (Docker updates release a patch); ADR 0030 kept (`chore:` runs chaos as `build: docker:` did)
  - Tests: Docker job; Compose validation unchanged

## D-07: The release job keeps the token away from install scripts

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-08)
- **Decision:** In `release.yml` the checkout does not keep the credentials (`persist-credentials: false`), the release tooling is installed with `npm ci --ignore-scripts`, and the token is given only to the step that runs semantic-release (and the step that pushes the bootstrap tag). The personal access token itself stays (ADR 0018).
- **Rejected alternatives:** additionally replacing the classic PAT by a fine-grained token or a GitHub App (a step in GitHub outside the repository; not chosen); leaving it.
- **Affects:**
  - Requirements: `development-release` → Automatic releases: kept in behaviour; a new requirement on the protection of the release token (phase 3)
  - ADRs and earlier decisions: ADR 0018 kept
  - Tests: only after the merge on `main` (see F-14)

## D-08: All GitHub Actions pinned by full commit SHA

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-09)
- **Decision:** Every `uses:` of an action in `.github/workflows/` names a full commit SHA with the version as a comment; Dependabot (`github-actions`) keeps SHA and comment current.
- **Rejected alternatives:** third-party actions only; keeping the tags.
- **Affects:**
  - Requirements: `development-release` → new requirement on pinned actions (phase 3)
  - ADRs and earlier decisions: ADR 0030 kept (the skip rule matches the branch `dependabot/github_actions/`, not the tag)
  - Tests: every workflow runs on the pull request (tests, chaos); release.yml only after the merge

## D-09: One `fix:` pull request

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** derived (F-13: one `fix:` pull request fits when the shipped image changes; D-05 and D-06 change it; the user chose the branch `fix/close-vulnerabilities` on 2026-12-18)
- **Decision:** All changes go into one pull request with a `fix:` title (patch release); the image changes through D-05 and D-06, so the release is not empty.
- **Rejected alternatives:** splitting into `fix:` (image) and `ci:`/`build:` (pipeline).
- **Affects:**
  - Requirements: none
  - ADRs and earlier decisions: ADR 0015 kept
  - Tests: none

## D-10: Install scripts off where they are not needed; a cooldown for version updates

- **Status:** accepted; refined by D-18 (exception `/opt/migrate`), D-19 (no cooldown for Docker), D-24 (`.npmrc` instead of flags)
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-10)
- **Decision:** `npm ci` runs with `--ignore-scripts` for `chaos/` (CI and `make chaos`), for the release tooling in the root (together with D-07) and for `app/` in CI, where the needed steps (`prisma generate`, `nuxt prepare`) are called explicitly, as the image build already does. Dependabot gets a cooldown of a few days for version updates of every ecosystem; security updates are not delayed. Assumption, to be verified in phase 3: Dependabot supports a `cooldown` setting that does not apply to security updates. Assumption, to be verified by the tests: `app/` works in CI without the install scripts of `@prisma/engines`, `prisma`, `esbuild` and `unrs-resolver` (`app/package-lock.json`, `hasInstallScript`); if not, this is a new finding for the user.
- **Rejected alternatives:** `--ignore-scripts` only; cooldown only; nothing.
- **Affects:**
  - Requirements: `development-release` → Dependency updates: modified (cooldown); → Continuous integration and Chaos tests: kept in behaviour; a new requirement on install scripts (phase 3)
  - ADRs and earlier decisions: ADR 0028 kept (`make chaos` keeps its interface)
  - Tests: every CI job and the chaos run prove it

## D-11: GitHub settings and a SECURITY.md are out of scope

- **Status:** accepted; refined by D-21 (the list of accepted vulnerabilities is a file next to the overrides, not the ADR)
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-11)
- **Decision:** This change does not check or document GitHub settings (alerts, security updates, secret scanning, push protection, private reporting) and adds no SECURITY.md. The record of accepted vulnerabilities (D-02) therefore lives in the new ADR.
- **Rejected alternatives:** a checklist in the ADR plus SECURITY.md; a checklist only.
- **Affects:**
  - Requirements: none
  - ADRs and earlier decisions: ADR 0018 kept
  - Tests: none

## D-12: The docs point to the maintained Watchtower fork

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-12)
- **Decision:** README and `docker-compose.labels.yml` name the maintained fork `nicholas-fedor/watchtower` instead of `containrrr/watchtower`. The label stays the same, so the requirement text does not change.
- **Rejected alternatives:** recommending Diun only (would modify `operations` → Optional labels for update tools); leaving it.
- **Affects:**
  - Requirements: `operations` → Optional labels for update tools: kept
  - ADRs and earlier decisions: none
  - Tests: Compose validation (unchanged file structure)

## D-13: One release dry run before the merge

- **Status:** accepted; refined by D-22 (how the dry run runs)
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-14)
- **Decision:** Before the merge, semantic-release runs once with `--dry-run` and the new settings of D-07, D-08 and D-10 (tooling installed with `--ignore-scripts`); the result goes into `test-plan.md` as a manual check. How it runs (locally or a temporary workflow) is decided in the test plan.
- **Rejected alternatives:** watching the first release after the merge.
- **Affects:**
  - Requirements: none
  - ADRs and earlier decisions: none
  - Tests: manual check in `test-plan.md`

## D-14: Both FROM lines name the Node image literally by tag and index digest

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** derived (F-16: Dependabot does not resolve `ARG` in `FROM` (inferred); confirmed by git that no Dependabot pull request for docker, docker-compose or github-actions was ever merged; D-06 needs a pin Dependabot can read; ADR 0016 needs one digest valid for amd64 and arm64)
- **Decision:** `ARG NODE_VERSION` is removed; both `FROM` lines of `app/Dockerfile` (`base` and `build-base` with `--platform=$BUILDPLATFORM`) read `node:24-alpine@sha256:<digest>` with the same multi-arch index digest. The Node major ignore rule in `.github/dependabot.yml` stays.
- **Rejected alternatives:** keeping the ARG and pinning the digest through a second ARG (Dependabot would still not see it, inferred).
- **Affects:**
  - Requirements: covered by D-06 (Dependency updates)
  - ADRs and earlier decisions: ADR 0016 kept
  - Tests: Docker job (amd64), chaos run (amd64 and arm64 natively); manual multi-arch build in the dry run workflow (D-22)

## D-15: The lasting guard rests on the weekly version updates

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** derived (F-21; D-11 keeps GitHub settings out of scope, so no requirement may depend on an unchecked setting)
- **Decision:** Requirements of this change rely on Dependabot's weekly version updates. Dependabot security updates are named only as "if enabled in GitHub"; the cooldown (D-10) is configured so that it does not delay them.
- **Rejected alternatives:** making security updates part of the guard (would need a manual check of the setting, against D-11).
- **Affects:**
  - Requirements: wording of the new requirements (phase 3)
  - ADRs and earlier decisions: none
  - Tests: none

## D-16: Archive limit-chaos-runs-for-dependabot first, then modify its requirement here

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-15)
- **Decision:** The change `limit-chaos-runs-for-dependabot` is archived and merged into `main` before phase 3 of this change writes its delta specs; its open manual checks (M-5 to M-9) stay recorded as open there. This branch is then brought up to date with `main`, and this change modifies `development-release` → "Chaos runs for dependency updates" (scenario "Runtime update": `chore: docker:` instead of `build: docker:`) and amends ADR 0030 (prefix list in §Context and §Decision; the Prisma CLI of the image comes from its own lockfile, D-05).
- **Rejected alternatives:** amending ADR 0030 only and archiving the stale scenario into the main spec; editing the approved delta of limit-chaos on this branch.
- **Affects:**
  - Requirements: `development-release` → Chaos runs for dependency updates: modified (after the archive)
  - ADRs and earlier decisions: ADR 0030 extended (amendment note naming D-05, D-06); limit-chaos-runs-for-dependabot M-7: the `build: docker:` part is replaced by `chore: docker:`; the archived test plan stays unchanged, and the check lives in M-10 of this change (verifier V-5)
  - Tests: chaos.yml behaviour unchanged (a `chore: docker:` title is not on the skip list)

## D-17: The Docker build fails when the Prisma CLI and @prisma/client differ

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-17)
- **Decision:** The migration tooling of D-05 lives in `app/migrate/` (inside the build context `./app`). A step in the runtime stage of `app/Dockerfile` stops the build when the version of `prisma` in `app/migrate/package-lock.json` differs from `@prisma/client` in `app/package.json`; this runs in the required Docker job and is a consistency check, not a vulnerability scan (D-03). `app/.dockerignore` excludes `**/node_modules`.
- **Rejected alternatives:** additionally one Dependabot entry over both directories with a shared Prisma group; review only.
- **Affects:**
  - Requirements: `development-release` → Dependency updates: modified (directory `app/migrate`); new scenario on the version check (phase 3)
  - ADRs and earlier decisions: ADR 0030 rule "branch names prisma" kept (applies to the new directory's Prisma branch)
  - Tests: Docker job fails on a mismatch (negative case to prove in the test plan)

## D-18: Install scripts stay on in /opt/migrate as the one exception

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-18)
- **Decision:** `npm ci` in `/opt/migrate` runs the install scripts of the Prisma CLI (schema engine for the target platform). This is the only named exception to D-10/D-24 and is set explicitly in `app/Dockerfile`.
- **Rejected alternatives:** `--ignore-scripts` plus an explicit engine fetch at build time; `--ignore-scripts` and a fetch at runtime.
- **Affects:**
  - Requirements: new requirement on install scripts names the exception (phase 3); `operations` → Migrations on every start kept
  - ADRs and earlier decisions: none
  - Tests: both migration runs of the Docker job; chaos run on arm64

## D-19: Docker updates weekly and without cooldown

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-25)
- **Decision:** The docker entry of Dependabot stays weekly and gets no cooldown; a new digest of the base image leads to a patch release (D-06). The cooldown of D-10 applies to the npm and GitHub Actions entries only.
- **Rejected alternatives:** the same cooldown for all ecosystems; a monthly schedule for Docker.
- **Affects:**
  - Requirements: `development-release` → Dependency updates: modified (cooldown per ecosystem)
  - ADRs and earlier decisions: ADR 0015 extended (more frequent patch releases)
  - Tests: none (configuration; checked after the merge by the first Dependabot run)

## D-20: Vulnerabilities in OS packages follow the rule of D-02

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-19)
- **Decision:** A finding in an Alpine package of the image (base image or `apk add openssl`) is closed by the next base image digest (D-06, D-19); until then it is accepted with a record (D-21). No `apk upgrade` in the Dockerfile, so builds stay reproducible.
- **Rejected alternatives:** `apk upgrade --no-cache`; leaving OS findings out of the proof.
- **Affects:**
  - Requirements: the requirement of D-02 covers OS packages too (phase 3)
  - ADRs and earlier decisions: none
  - Tests: manual image scan (D-04)

## D-21: Overrides and accepted vulnerabilities are re-checked with each Dependabot update of their parent

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-20)
- **Decision:** The list of overrides and accepted vulnerabilities lives in one short file next to the overrides (name chosen in phase 3), each entry with package, advisory, parent package, whether it is reachable in what ships, date, and how it is closed. When Dependabot updates a parent named in the list (for example the Prisma group, `nuxt`, `@mapbox/node-pre-gyp`, `semantic-release`, the base image), its entries are checked again in that pull request and removed when no longer needed. Overrides use ranges (`>=fixed <next major`) instead of exact versions. The new ADR holds the rule, not the list.
- **Rejected alternatives:** a check on every release (a lasting process close to a scan, D-03); no trigger.
- **Affects:**
  - Requirements: new requirement on overrides and accepted vulnerabilities (phase 3)
  - ADRs and earlier decisions: D-02 and D-11 refined (the list is no longer in the ADR)
  - Tests: none automatic; reviewed in Dependabot pull requests

## D-22: The dry run runs in a temporary workflow on the branch

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-22); refines D-13
- **Decision:** A temporary `workflow_dispatch` workflow on this branch copies the release job with the settings of D-07, D-08, D-10/D-24 (`persist-credentials: false`, tooling with ignored install scripts, SHA-pinned actions) and runs `npx semantic-release --dry-run --no-ci --branches fix/close-vulnerabilities` with the GITHUB_TOKEN only; a second job builds the image for amd64 and arm64 with the SHA-pinned docker actions without pushing. The workflow is removed before the merge; the result goes into `test-plan.md`.
- **Rejected alternatives:** a local run in a `node:26` container with the user's token; watching the first release after the merge.
- **Affects:**
  - Requirements: none
  - ADRs and earlier decisions: none
  - Tests: manual check in `test-plan.md`

## D-23: The bootstrap tag step is removed

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-23)
- **Decision:** The step "Bootstrap version tag" of `release.yml` and its paragraph in README §Releases are removed; the repository has version tags (up to v0.29.5), so the step never runs, and with D-07 it would need the token.
- **Rejected alternatives:** keeping it with the token for that step only.
- **Affects:**
  - Requirements: none (no spec or ADR names the step; README only)
  - ADRs and earlier decisions: ADR 0015 kept
  - Tests: dry run (D-22)

## D-24: Install scripts are switched off by a .npmrc per directory

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-24); refines D-10
- **Decision:** `app/`, the root and `chaos/` each get a `.npmrc` with `ignore-scripts=true`, which also covers installs on the host. `tests.yml` calls `prisma generate` and `nuxt prepare` explicitly before lint (eslint imports `./.nuxt/eslint.config.mjs`). The exception of D-18 is set explicitly in `app/Dockerfile`.
- **Rejected alternatives:** flags on the single commands only; both.
- **Affects:**
  - Requirements: new requirement on install scripts (phase 3)
  - ADRs and earlier decisions: none
  - Tests: every CI job, the chaos run and `make test`

## D-25: Cooldown of 3 days for npm and GitHub Actions

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, question in phase 3 on the number of days of D-10)
- **Decision:** Every npm entry (`/app`, `/app/migrate`, `/`, `/chaos`) and the github-actions entry of `.github/dependabot.yml` get `cooldown: default-days: 3`. The docker and docker-compose entries get none (D-19). GitHub documents that the cooldown does not apply to security updates (checked 2026-12-18, `challenge.md` Phase 3).
- **Rejected alternatives:** 7 days; 1 day.
- **Affects:**
  - Requirements: `development-release` → Dependency updates: modified (cooldown)
  - ADRs and earlier decisions: none
  - Tests: configuration; checked after the merge by the next Dependabot run

## D-26: The configuration rules are checked by a node:test file in the required job

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-27 in phase 4)
- **Decision:** A new `.github/tests/supply-chain.test.mjs` (Node's built-in `node:test`, no new dependency, line-based reading of the files) checks the rules of this change that live in configuration: SHA pins with version comment (D-08, D-29), `.npmrc` with `ignore-scripts=true` in `app/`, the root and `chaos/` (D-24), the explicit generation steps in `tests.yml` (D-24), the same index digest in both `FROM` lines and no `apk upgrade` (D-06, D-14, D-20), `postgres` without a digest (D-06), the Dependabot entries, prefixes and cooldown (D-05, D-06, D-19, D-25), `persist-credentials: false` and the token only on the semantic-release step (D-07), no bootstrap step (D-23), and a row in `docs/known-vulnerabilities.md` for every `overrides` entry (D-21). It runs in the job "Lint, type check and tests" of `tests.yml` together with the phase gate tests. It is a consistency check of the repository, not a vulnerability scan (D-03 kept), and adds no required check (ADR 0018 kept).
- **Rejected alternatives:** a one-off desk check before the merge only.
- **Affects:**
  - Requirements: none (test of the new requirements)
  - ADRs and earlier decisions: D-03 kept; ADR 0018 kept
  - Tests: new file `.github/tests/supply-chain.test.mjs`; `tests.yml` runs it

## D-27: The Prisma version check is a script with a unit test

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-27 in phase 4); refines D-17
- **Decision:** The check of D-17 is the script `app/migrate/check-version.mjs <lockfile> <package.json>`. It exits non-zero with both versions in the message when `prisma` of the lockfile differs from `@prisma/client` of the package file, or when one of them is missing. The runtime stage of `app/Dockerfile` runs it before `npm ci`. `.github/tests/prisma-version.test.mjs` tests it with fixture files; one real build with a changed version proves the wiring.
- **Rejected alternatives:** an inline `node -e` in the Dockerfile, proven by a manual build only.
- **Affects:**
  - Requirements: `development-release` → Migration tooling from its own lockfile (unchanged; how it is checked)
  - ADRs and earlier decisions: D-17 refined
  - Tests: `.github/tests/prisma-version.test.mjs`; manual check of the build

## D-28: The manual image scan uses Grype without the Docker socket

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-28 in phase 4); refines D-04
- **Decision:** The one image scan of D-04 runs the official `anchore/grype` container, pinned by digest, on an archive of `cardkeeper:ci` made with `docker save` and mounted read-only; the Docker socket is not given to the scanner. Threshold: high and critical. The digest used and the result go into `test-plan.md`.
- **Rejected alternatives:** Trivy in the same way; Docker Scout (needs a Docker Hub login).
- **Affects:**
  - Requirements: none
  - ADRs and earlier decisions: D-04 refined
  - Tests: manual check in `test-plan.md`

## D-29: Local reusable workflows are exempt from the SHA pin

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-26 in phase 4); refines D-08
- **Decision:** The SHA pin of D-08 applies to every action and reusable workflow from another repository. A local reference starting with `./` (today `uses: ./.github/workflows/tests.yml` in `release.yml`) comes from the same commit and has no SHA.
- **Rejected alternatives:** no exemption, with the test workflow inlined into `release.yml`.
- **Affects:**
  - Requirements: `development-release` → Actions pinned by commit: wording and scenario
  - ADRs and earlier decisions: D-08 refined
  - Tests: `.github/tests/supply-chain.test.mjs` skips `./` references

## D-30: The dry run starts on a push to the change branch

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, instruction to carry out the proposed fix of F-30); refines D-22
- **Decision:** `release-dry-run.yml` keeps `workflow_dispatch` and is also started by a push to `fix/close-vulnerabilities`, because GitHub offers `workflow_dispatch` only for workflows on the default branch. What it checks does not change; it is still removed before the merge.
- **Rejected alternatives:** a `pull_request` trigger (would run on every pull request push of other branches too, until removed).
- **Affects:**
  - Requirements: none
  - ADRs and earlier decisions: D-22 refined
  - Tests: manual checks M-5, M-6

## D-31: The runtime image contains no npm, npx or corepack

- **Status:** accepted
- **Date:** 2026-12-18
- **Origin:** user decision (2026-12-18, answer to F-31 in phase 6)
- **Decision:** The runtime stage of `app/Dockerfile` removes `/usr/local/lib/node_modules/npm`, `/usr/local/lib/node_modules/corepack`, `/usr/local/bin/npm`, `/usr/local/bin/npx` and `/usr/local/bin/corepack` in the same step as, and after, the install of `/opt/migrate`. The base, dev, deps and build stages keep them. `.github/tests/supply-chain.test.mjs` checks it.
- **Rejected alternatives:** recording the bundled npm packages as accepted until a new base image brings an npm with `tar` 8.
- **Affects:**
  - Requirements: `security` → Known vulnerabilities are closed where possible: new scenario
  - ADRs and earlier decisions: ADR 0031 extended
  - Tests: S (new rule); Docker job (both migration runs), chaos run, image scan (M-2 again)

## Revised earlier decisions

| Earlier requirement or decision | Revised by | Reason | How it is documented |
|---|---|---|---|
| `development-release` → Dependency updates ("the Docker/Compose/Actions updates use `build:`", README §Releases) | D-06 | Without a release a patched base image never reaches the published image (F-07) | MODIFIED requirement in the delta spec: Dockerfile updates use `chore:`; Compose and Actions stay `build:`; README §Releases adjusted |
| `development-release` → Dependency updates (directories and settings) | D-05, D-10 | One more npm directory (`/opt/migrate` tooling) and a cooldown for version updates | MODIFIED requirement in the delta spec |
| `development-release` → Chaos runs for dependency updates, scenario "Runtime update" (from `limit-chaos-runs-for-dependabot`, after its archive) | D-06, D-16 | Docker updates of the Dockerfile are titled `chore: docker:` | MODIFIED requirement in the delta spec, written after the archive of limit-chaos (D-16) |
| ADR 0030 §Context (prefix list; "the runtime image installs the Prisma CLI from the development dependencies") and §Decision (prefix list) | D-05, D-06, D-16 | The prefix of Docker updates and the source of the Prisma CLI in the image change | Amendment note in ADR 0030 pointing to the new ADR; the decision of ADR 0030 itself stays |
| ADR 0015 §Consequences ("Dependabot updates are `chore:` (patch) or `build:` (no release)") | D-06, D-19 | Base image digests now lead to patch releases, close to weekly | The new ADR extends ADR 0015; ADR 0015 stays accepted |
| README §Releases, bootstrap paragraph (`v0.0.0`) | D-23 | Dead step with token access | Paragraph removed; no spec or ADR names it |
