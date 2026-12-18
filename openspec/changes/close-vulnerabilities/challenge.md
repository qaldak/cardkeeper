# Challenge: close-vulnerabilities

## Requirement

Given by the user on 2026-12-18, verbatim (German):

> Vulnerabilities im Repo sollen möglichst geschlossen und behoben werden. Das Repo soll so sicher wie möglich und schädliche oder unsichere Software vermieden werden.

English rendering (for reference only; the German text above is the source): vulnerabilities in the repository shall be closed and fixed as far as possible. The repository shall be as secure as possible, and malicious or insecure software shall be avoided.

## Context read

- Specs: `security` (all requirements); `development-release` → Dependency updates, Continuous integration, Automatic releases, Tests, Chaos tests; `operations` → Hardening and resources, No telemetry in the containers, Optional labels for update tools, Update labels for the database
- ADRs and earlier decisions: ADR 0015, 0016, 0018, 0021, 0028, 0030; archived change `2026-12-18-add-chaos-tests`; active change `limit-chaos-runs-for-dependabot`
- Code and config: `.github/dependabot.yml`, `.github/workflows/{tests,release,chaos}.yml`, `app/Dockerfile`, `docker-compose*.yml`, `app/package.json` and lockfile, root `package.json` and lockfile, `chaos/package.json`, `.releaserc.json`, `Makefile`
- Vulnerability state on 2026-12-18 (`npm audit` against the lockfiles of origin/main 758b054, release 0.29.5):
  - `app/`: 19 (15 moderate, 4 high); without dev dependencies 13 (9 moderate, 4 high). High: `effect` 3.20.0 (GHSA-7589-6fvf-x4pw, pinned exactly by `@prisma/config` 7.10.1, the newest Prisma 7) and `tar` 7.5.24 (22 advisories, via `@mapbox/node-pre-gyp` 2.0.3 `^7.4.0`; fixed only in tar 8.x). Moderate: `minimatch` 10.2.6/11.0.9 via eslint, glob, archiver → nitropack → nuxt 4.7.1. npm offers only downgrades (`--force`: prisma 6.12.0, nuxt 4.6.3).
  - root (release tooling): 17 (15 moderate, 2 high), almost all inside the `npm` package bundled by `@semantic-release/npm`; `semver` fixable by `npm audit fix`.
  - `chaos/`: 0.
  - The Prisma CLI in the runtime image is installed separately in `/opt/migrate` (`app/Dockerfile`), outside `app/package-lock.json`.
- GitHub's own count, shown on `git push` on 2026-12-18: "48 vulnerabilities on qaldak/cardkeeper's default branch (39 high, 8 moderate, 1 low)" (inferred: counted per advisory and manifest, so higher than `npm audit`; the single alerts were not read).
- Not checked: GitHub Dependabot alerts, code scanning, secret scanning and the ruleset (`gh` is not signed in inside the sandbox); OS packages of `node:24-alpine` and `postgres:16-alpine` (no image scanner available locally).

## Findings

| ID | Type | Severity | Finding | Source | Status |
|---|---|---|---|---|---|
| F-01 | ambiguity | blocking | Scope open: one-off clean-up of today's audit findings, or also a lasting guard; which layers (npm in app/root/chaos, base images, Prisma CLI in the image, Actions and release token, GitHub settings, application code); "malicious software" = known CVEs only or also compromised packages | Requirement 2026-12-18; audit summary above | resolved → D-01 |
| F-02 | contradiction | blocking | Adding scans reverses the decision of 2026-10-21 that the review point "scans" is not implemented; what kind of scans the review meant is not documented | `development-release` → Working agreements (spec.md:124); ADR 0021 §Considered alternatives | resolved → D-03 |
| F-03 | ambiguity | blocking | No rule for vulnerabilities without a compatible upstream fix: `effect` pinned exactly by `@prisma/config` 7.10.1, `tar` only fixed in 8.x behind `^7.4.0`, `minimatch` behind nuxt; npm only offers downgrades (against Prisma 7 / Nuxt 4); root findings sit inside the bundled `npm` package, which overrides do not reach (inferred) | app/package-lock.json (`@prisma/config`, `@mapbox/node-pre-gyp`); package-lock.json (`npm` bundleDependencies); openspec/config.yaml (Stack) | resolved → D-02 |
| F-04 | risk | non-blocking | The Prisma CLI in the runtime image is installed in `/opt/migrate` without a lockfile, with install scripts, as root; overrides in app/package.json do not reach it, so `effect` 3.20.0 ships whatever F-03 decides | app/Dockerfile (runtime stage, `npm install … prisma@…`); app/package-lock.json (prisma `hasInstallScript`) | resolved → D-05 |
| F-05 | test | blocking | "Closed" has no measurable definition: `npm audit --omit=dev` counts build-time packages and misses `/opt/migrate` and the OS packages of the images; tool, threshold, artefact and exceptions are needed for the test plan | audit summary; app/Dockerfile (runtime stage); `development-release` → Continuous integration | resolved → D-04 |
| F-06 | risk | non-blocking | An audit gate in `tests.yml` would block every pull request and the release (release.yml calls tests.yml); a fourth required check changes the GitHub ruleset (ADR 0018); skips only via job `if:`, never `paths:` | .github/workflows/release.yml (`quality` job); ADR 0018 §Decision | dropped (no CI gate, D-03) |
| F-07 | gap | non-blocking | Base image patches never reach the published image: `build: docker` gives no release; the floating `FROM node:${NODE_VERSION}-alpine` gives no Dependabot pull request (inferred); digest pinning of `postgres` in Compose would conflict with the Watchtower label requirement | .github/dependabot.yml (docker entry); ADR 0015; app/Dockerfile:8; `operations` → Update labels for the database | resolved → D-06 |
| F-08 | risk | non-blocking | The release PAT (may bypass the protection of `main`) stays in `.git/config` after checkout while `npm ci` runs install scripts of the release tooling (inferred: `persist-credentials` default true) | .github/workflows/release.yml (checkout `token:`, `npm ci`); ADR 0018 | resolved → D-07 |
| F-09 | option | non-blocking | Actions are pinned by movable tags (`@v7`, `@v4` …), including jobs with `contents: write` / `packages: write`; pinning by SHA with Dependabot keeping them current; ADR 0030 skip rule matches by branch name and stays valid | .github/workflows/*.yml; .github/dependabot.yml (github-actions); chaos.yml (job `if`) | resolved → D-08 |
| F-10 | option | non-blocking | Install scripts are disabled only in the image build; CI (`tests.yml`) and `make chaos` on the developer host run them; no delay for freshly published versions (Dependabot `cooldown`, availability to be verified) | app/Dockerfile (`--ignore-scripts`); .github/workflows/tests.yml; Makefile (`npm --prefix chaos ci`) | resolved → D-10 |
| F-11 | gap | non-blocking | GitHub settings (alerts, security updates, secret scanning, push protection, private reporting, code scanning) live outside the repo; no SECURITY.md | ADR 0018 §Consequences (settings not checkable); repository root | resolved → D-11 |
| F-12 | risk | non-blocking | The docs point to `containrrr/watchtower` (no release since 2023, needs the Docker socket) | docker-compose.labels.yml:12; README.md (§Updates link); `operations` → Optional labels for update tools | resolved → D-12 |
| F-13 | ambiguity | non-blocking | `fix:` gives a patch release; workflow, Dependabot and docs changes alone are `ci:`/`build:`; one `fix:` PR fits only if the shipped image changes | `development-release` → Branch names; README §Releases; .releaserc.json | resolved → D-09 |
| F-14 | test | non-blocking | Changes to the release tooling are only exercised after the merge (release.yml runs on `main`); overrides across majors need lint, typecheck, tests, both migration runs and the chaos run on arm64 | .github/workflows/release.yml (`on: push`); tests.yml (docker job); chaos.yml | resolved → D-13 |
| F-15 | contradiction | blocking | D-05/D-06 make text of the unarchived change `limit-chaos-runs-for-dependabot` and ADR 0030 wrong: scenario "Runtime update" and ADR 0030 §Decision name `build: docker:`, ADR 0030 §Context says the image installs the Prisma CLI from the development dependencies of `app/`, open manual check M-7 names `build: docker:`; behaviour stays (a `chore: docker:` title is not on the skip list) | openspec/changes/limit-chaos-runs-for-dependabot/specs/development-release/spec.md (Scenario: Runtime update); docs/adr/0030-chaos-runs-for-dependabot-updates.md §Context, §Decision; limit-chaos-runs-for-dependabot/test-plan.md M-7; its harness.yaml `phase: done`, not archived | resolved → D-16 |
| F-16 | gap | non-blocking | D-06 needs literal `node:24-alpine@sha256:<index digest>` in both `FROM` lines (ARG removed); the digest must be the multi-arch index digest (ADR 0016: `$BUILDPLATFORM` stage and arm64 runtime). Confirmed by git: no Dependabot pull request for docker, docker-compose or github-actions was ever merged (all 66 Dependabot merges are npm) | app/Dockerfile:6,8,21; .github/dependabot.yml (docker entry); `git log origin/main --merges --grep=dependabot/` | resolved → D-14 |
| F-17 | risk | non-blocking | D-05 drops today's guarantee that the CLI in the image equals `@prisma/client` (Dockerfile reads the version from app/package.json); Dependabot groups act per directory, so two separate Prisma pull requests can ship a mismatch (inferred); location of the directory open (build context `./app`, `.dockerignore` has `node_modules` without `**/`) | app/Dockerfile:60-61; .github/dependabot.yml:15; app/.dockerignore:1; decisions.md D-05 | resolved → D-17 |
| F-18 | gap | non-blocking | Whether install scripts run in `/opt/migrate` is open; today Prisma's install scripts run there as root (`@prisma/engines`, `prisma` have `hasInstallScript`); without them the schema engine may be fetched at start or missing (inferred) | app/package-lock.json (`@prisma/engines`, `prisma`); app/Dockerfile:63-64; decisions.md D-05, D-10 | resolved → D-18 |
| F-19 | gap | non-blocking | D-02 covers npm only; the image scan of D-04 also reports Alpine packages (`openssl` added on top of the base); no rule for OS packages (wait for the next digest, `apk upgrade`, accept) | app/Dockerfile:11,23; decisions.md D-02, D-04 | resolved → D-20 |
| F-20 | gap | non-blocking | Overrides and accepted vulnerabilities have no review trigger (no scans by D-03, no GitHub settings by D-11); exact overrides are not bumped by Dependabot (inferred); a living list in an ADR does not fit the ADR format | decisions.md D-02, D-03, D-11; CLAUDE.md (ADR format) | resolved → D-21 |
| F-21 | ambiguity | non-blocking | Is the lasting guard meant to include Dependabot security updates (a GitHub setting, unchecked by D-11) or only the weekly version updates? Docker has no security updates. CHANGELOG/merges show transitive npm updates (e.g. #124, #126), so security updates appear to be on (inferred) | decisions.md D-01, D-10, D-11; `git log --merges` | resolved → D-15 |
| F-22 | test | non-blocking | The dry run of D-13 needs `--no-ci --branches <branch>` and a token with push access (inferred); a local run needs Node 26 on the host (against "Development without a host installation"); it does not exercise `persist-credentials: false`, the per-step token or the SHA-pinned actions of the docker job | .releaserc.json (`branches`); release.yml (Node 26); `development-release` → Development without a host installation; decisions.md D-13 | resolved → D-22 |
| F-23 | option | non-blocking | With `persist-credentials: false` the bootstrap step's `git push origin v0.0.0` has no credentials; tags up to v0.29.5 exist, so the step never runs again | release.yml (Bootstrap version tag); README §Releases (bootstrap paragraph); decisions.md D-07 | resolved → D-23 |
| F-24 | option | non-blocking | A `.npmrc` with `ignore-scripts=true` per directory would be one lasting place for D-10 (also for host installs) instead of flags on four command lines; the dev/test image already runs lint, type check and tests after `npm ci --ignore-scripts`; CI needs `nuxt prepare` before lint (eslint imports `./.nuxt/eslint.config.mjs`); `vue-demi` also has an install script | app/Dockerfile:40; docker-compose.dev.yml (test command); app/eslint.config.mjs:2; Makefile; tests.yml; release.yml | resolved → D-24 |
| F-25 | risk | non-blocking | Under D-06 every new digest of `node:24-alpine` becomes a patch release (inferred: close to weekly), each with a chaos run and a Watchtower pull on the Pi; the cooldown of D-10 would delay patched base images, Docker has no security updates | .github/dependabot.yml (docker, weekly); decisions.md D-06, D-10 | resolved → D-19 |
| F-26 | gap | non-blocking | `release.yml` calls the local reusable workflow `./.github/workflows/tests.yml`; a local path has no commit SHA, so the scenario "Workflow files" (each `uses:` names a 40-character SHA) cannot hold as written | .github/workflows/release.yml:16; delta spec `development-release` → Actions pinned by commit | resolved → D-29 |
| F-27 | test | non-blocking | The project has no test level for repository configuration (workflows, Dependabot, Dockerfile, `.npmrc`); the last change checked such rules by hand. The only `node:test` files are the phase gate tests, run in the required job. The D-17 check as an inline `node -e` can only be proven by a Docker build | .github/workflows/tests.yml (step "Harness phase gate tests"); `openspec/changes/archive/2026-12-18-limit-chaos-runs-for-dependabot/test-plan.md`; design.md Decision 3 | resolved → D-26, D-27 |
| F-28 | test | non-blocking | D-04 leaves the image scanner to the test plan; a scanner is itself third-party software, and handing it the Docker socket gives it control of the host | decisions.md D-04 | resolved → D-28 |
| F-29 | gap | non-blocking | The requirement "Release token only for the release step" speaks of the release workflow; design Decision 8 names only the checkout of the release job, while the checkout of the docker job keeps its token in the git configuration too | delta spec `development-release`; .github/workflows/release.yml:81; design.md Decision 8 | resolved: the spec text applies, both checkouts of `release.yml` get `persist-credentials: false` (design Decision 8 adjusted) |
| F-30 | gap | non-blocking | GitHub starts a `workflow_dispatch` workflow only when the file is on the default branch; `release-dry-run.yml` exists only on the change branch, so the dry run of D-22 could not be started | GitHub docs, events that trigger workflows (`workflow_dispatch`); .github/workflows/release-dry-run.yml | resolved → D-30 |
| F-31 | gap | non-blocking | The image scan (M-2) finds `tar` 7.5.22 (21 high, 1 moderate), `glob` 13.0.6 and `minimatch` 10.2.5 in the image: the packages bundled in npm (inferred: the npm of the Node base image, since `npm audit` of `app/migrate/` finds none). Nothing in the runtime image runs npm (`docker-entrypoint.sh` calls `node` and `./node_modules/.bin/prisma`, the health check `wget`) | Grype scan 2026-12-18 (user, local); app/docker-entrypoint.sh; app/Dockerfile (HEALTHCHECK) | resolved → D-31 |
| F-32 | gap | non-blocking | The image scan finds `busybox`, `busybox-binsh` and `ssl_client` 1.38.0-r9 of the base image: CVE-2026-124747, CVE-2026-38755, CVE-2026-38753 (high) and CVE-2025-60876 (medium), fixed in r10 to r13. The pinned digest is the current `node:24-alpine` of 2026-12-18 | Grype scan 2026-12-18 (user, local); app/Dockerfile | resolved by D-20: recorded in `docs/known-vulnerabilities.md`, closed by the next base image digest, no `apk upgrade` |

## Questions and answers

### Round 1 (2026-12-18)

- **Q (F-01):** Scope? Options: fix now plus lasting guard for the shipped image, the CI and release pipeline and the dependency rules, application code out of scope (recommended); one-off fix only; everything including application code review and SAST.
  **A:** Fix now plus lasting guard (shipped image, CI and release pipeline, dependency rules; application code out of scope). → D-01
- **Q (F-02):** Does the requirement revise the decision of 2026-10-21 that "scans" are not implemented? Options: revise for dependency and image scans (recommended); revise fully; keep it.
  **A:** Keep it. → contradicts the answer to F-05; follow-up question in round 1b.
- **Q (F-03):** Vulnerabilities without a compatible fix? Options: npm `overrides` where CI proves they work, otherwise accept with a dated record and remove when upstream fixes (recommended); document only; allow downgrades.
  **A:** Override where CI proves it works, otherwise accept with a dated record. → D-02
- **Q (F-05):** What measures "closed"? Options: scan of the built image at high/critical plus `npm audit --audit-level=high` per lockfile with the list of accepted exceptions (recommended); npm audit only; manual per release.
  **A:** Image scan plus `npm audit` per lockfile. → contradicts the answer to F-02; follow-up question in round 1b.

### Round 1b (2026-12-18)

- **Q (F-02, F-05):** The answers to F-02 ("keep: no scans") and F-05 ("image scan plus npm audit") contradict each other. Options: scans only as a one-off manual proof within this change, no lasting scan in CI, "Working agreements" unchanged, the lasting guard comes from Dependabot, pinning and disabled install scripts (recommended); lasting scans in CI after all (MODIFIED "Working agreements"); no scans at all, measure by the Dependabot alerts on GitHub.
  **A:** Scans only as a one-off manual proof within this change. → D-03 (F-02), D-04 (F-05); F-06 dropped (no CI gate, D-03)

### Round 1c (2026-12-18)

- **Q (F-04):** Prisma CLI in `/opt/migrate`? Options: own committed package.json and lockfile, installed with `npm ci`, watched by Dependabot (`chore:`, grouped with Prisma) (recommended); copy the CLI out of the build stage; leave it and accept.
  **A:** Own lockfile. → D-05
- **Q (F-07):** Base image patches? Options: pin `FROM` by tag and digest and give Docker updates the `chore:` prefix (patch release), Compose `db` stays on its tag (recommended); pin the digest only (`build:`, no release); leave it.
  **A:** Digest plus `chore:`. → D-06
- **Q (F-08):** Release token? Options: `persist-credentials: false` and `npm ci --ignore-scripts`, token only for the semantic-release step (recommended); the same plus replacing the classic PAT by a fine-grained token or GitHub App; leave it.
  **A:** Yes, in the workflow. → D-07
- **Q (F-09):** Pin Actions? Options: all by full commit SHA with a version comment (recommended); third-party (`docker/*`) only; keep tags.
  **A:** All by SHA. → D-08
- **Q (F-13):** not asked; derived: one `fix:` pull request fits because D-05 and D-06 change the shipped image. → D-09

### Round 1d (2026-12-18)

- **Q (F-10):** Install scripts and fresh versions? Options: `--ignore-scripts` for `chaos/` and the release tooling (explicit `prisma generate` / `nuxt prepare` in `app/`) plus a Dependabot cooldown of a few days for version updates, security updates unaffected (recommended); `--ignore-scripts` only; cooldown only; nothing.
  **A:** Both. → D-10
- **Q (F-11):** GitHub settings and SECURITY.md? Options: checklist in the new ADR confirmed by hand plus a short SECURITY.md (recommended); checklist only; out of scope.
  **A:** Out of scope. → D-11
- **Q (F-12):** Watchtower? Options: link the maintained fork `nicholas-fedor/watchtower`, same label (recommended); recommend Diun only; leave it.
  **A:** Link the fork. → D-12
- **Q (F-14):** Release changes are only exercised after the merge. Options: one manual `semantic-release --dry-run` with the new settings before the merge, result in the test plan (recommended); watch the first release after the merge.
  **A:** Dry run in the pull request. → D-13

### Round 2 (2026-12-18)

Findings F-15 to F-25 from the second challenger run (decisions D-01 to D-13 checked against each other and against specs, ADRs and code).

- **Q (F-16):** not asked; derived: D-06 only works with a literal tag and index digest in both `FROM` lines. → D-14
- **Q (F-21):** not asked; derived from D-11 (GitHub settings out of scope): the lasting guard rests on the weekly version updates; security updates are named only as "if enabled in GitHub". → D-15
- **Q (F-15):** The text of the unarchived change `limit-chaos-runs-for-dependabot` (scenario "Runtime update", M-7) and ADR 0030 (prefix list, reason of the Prisma rule) become wrong. Options: archive `limit-chaos-runs-for-dependabot` first, then MODIFIED "Chaos runs for dependency updates" here plus an amendment of ADR 0030 (recommended); change ADR 0030 only here and archive limit-chaos unchanged; change the unarchived delta of limit-chaos on this branch.
  **A:** Archive first. → D-16
- **Q (F-17):** How is the equality of the Prisma CLI in the image and `@prisma/client` kept? Options: a check in the Docker build that fails when they differ, directory `app/migrate/`, `.dockerignore` with `**/node_modules` (recommended); additionally one Dependabot entry over both directories with a shared Prisma group; review only.
  **A:** Check in the build. → D-17
- **Q (F-18):** Install scripts in `/opt/migrate`? Options: keep them as the one named exception to D-10, proven by the two migration runs of the Docker job (recommended); off plus an explicit engine fetch at build time; off and fetch at runtime.
  **A:** Keep them as the exception. → D-18
- **Q (F-25):** Every new digest of `node:24-alpine` becomes a patch release. Options: weekly, accept the releases, no cooldown for Docker, cooldown for npm and Actions only (recommended); the same cooldown for all; monthly for Docker.
  **A:** Weekly without cooldown for Docker. → D-19
- **Q (F-19):** Vulnerabilities in OS packages of the image? Options: as D-02: wait for the next base digest, otherwise accept with a record, no `apk upgrade` (recommended); `apk upgrade --no-cache`; leave OS findings out of the proof.
  **A:** As D-02. → D-20
- **Q (F-20):** Review trigger and place of the list? Options: every Dependabot update of a parent named in the list re-checks its entries, overrides as ranges (`>=fixed <next major`), rule in the ADR, list in a short file next to the overrides (recommended); on every release; no trigger.
  **A:** On a Dependabot pull request. → D-21
- **Q (F-22):** How does the dry run of D-13 run? Options: a temporary `workflow_dispatch` workflow on the branch with the release job's new settings, `--dry-run --no-ci`, GITHUB_TOKEN only, plus a build without push for the docker actions, removed before the merge (recommended); locally in a `node:26` container with the user's token; watch the first release after the merge.
  **A:** Temporary workflow. → D-22 (refines D-13)
- **Q (F-23):** Bootstrap tag step in release.yml? Options: remove it and its README paragraph (recommended); keep it with the token for that step only.
  **A:** Remove. → D-23
- **Q (F-24):** `.npmrc` instead of flags for D-10? Options: `.npmrc` with `ignore-scripts=true` in `app/`, the root and `chaos/`, explicit `prisma generate && nuxt prepare` in tests.yml, the `/opt/migrate` exception set explicitly in the Dockerfile (recommended); flags only; both.
  **A:** `.npmrc` per directory. → D-24 (refines D-10)

### Confirmation (2026-12-18)

- **Q:** Are the decisions D-01 to D-24 complete and correct?
  **A:** Yes, complete. No blocking finding is open; phase 3 waits for the archive of `limit-chaos-runs-for-dependabot` in `main` (D-16).

### Phase 3 (2026-12-18)

- Assumptions of D-10, checked in the GitHub documentation on 2026-12-18 (docs.github.com, "Dependabot options reference" and "Supported ecosystems and repositories"; dependabot-core `docker/README.md`):
  - `cooldown` exists with `default-days`, `semver-major-days`, `semver-minor-days`, `semver-patch-days`, `include`, `exclude`; "This default cooldown does not apply to security updates"; for docker and github-actions only `default-days`. → confirmed
  - Actions pinned by commit SHA are supported, and "Dependabot updates the version documentation of GitHub Actions when the comment is on the same line". → confirmed (D-08)
  - Docker digest pins are supported ("Existing and newly introduced digest pins require an exact metadata match", also for multi-platform indexes); whether the digest of an unchanged tag is updated is not stated. → open, manual check after the merge
- **Q (D-10):** How many days of cooldown for npm and GitHub Actions? Options: 3 days (recommended); 7 days; 1 day.
  **A:** 3 days. → D-25

### Phase 4 (2026-12-18)

- **Q (F-27):** How are the configuration rules tested? Options: a `node:test` file `.github/tests/supply-chain.test.mjs` in the required job next to the phase gate tests, no new dependency, a configuration check and not a vulnerability scan (recommended); a one-off desk check only.
  **A:** `node:test` in CI. → D-26
- **Q (F-27, D-17):** How is the Prisma version check built and proven? Options: a script `app/migrate/check-version.mjs` called by the Dockerfile, unit-tested with fixture files, proven once by a real build with a changed version (recommended); an inline `node -e`, proven by one manual build.
  **A:** Script plus unit test. → D-27
- **Q (F-28):** Which scanner for the one manual image scan? Options: Grype from its official container pinned by digest, on a `docker save` archive mounted read-only, without the Docker socket (recommended); Trivy the same way; Docker Scout.
  **A:** Grype without the socket. → D-28
- **Q (F-26):** How does the SHA rule treat the local reusable workflow? Options: exempt `./` paths, the requirement speaks of actions from another repository (recommended); no exemption, inline `tests.yml` into `release.yml`.
  **A:** Exempt `./` paths. → D-29

### Phase 6 (2026-12-18)

- **F-30:** the dry-run workflow cannot be started by `workflow_dispatch` from the change branch. The user asked on 2026-12-18 to carry out the needed work ("Bitte ausführen"); the fix proposed to them before (a push trigger limited to the change branch) is applied. → D-30
- **Q (F-31):** What happens to the npm of the base image in the runtime image? Options: remove npm, npx and corepack in the runtime stage after the install of `/opt/migrate` (recommended); record the findings as accepted.
  **A:** Remove npm. → D-31
