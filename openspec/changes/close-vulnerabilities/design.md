# Design: close-vulnerabilities

## Context

See `proposal.md` (Why) and `challenge.md` (Context read) for the audit state of 2026-12-18.

**Where the open findings come from (`app/package-lock.json`):**
- `effect` 3.20.0 is pinned exactly by `@prisma/config` 7.10.1, the newest Prisma 7.
- `tar` 7.5.24 comes through `@vercel/nft` → `@mapbox/node-pre-gyp` `^7.4.0`; it is fixed only in tar 8.x.
- `minimatch` is requested in two ranges:
  - `^11.0.5` by eslint, glob and `@eslint/config-array`: the fixed 11.0.18 lies inside the range.
  - `^10.2.2` by `readdir-glob` (archiver → nitropack) and `@typescript-eslint/typescript-estree`: 10.x has no fix (newest 10.2.6).
- **Root:** the findings are bundled inside the `npm` package of `@semantic-release/npm`, so overrides cannot reach them. `semver` is fixable by a plain update.

**The image today (`app/Dockerfile`):**
- `FROM node:${NODE_VERSION}-alpine` with an `ARG`. git shows no Dependabot docker, compose or Actions pull request was ever merged (F-16).
- The runtime stage installs the Prisma CLI with `npm install prisma@<version from app/package.json>`, without a lockfile and with install scripts.
- The deps and dev stages already use `npm ci --ignore-scripts`, and the dev/test container runs lint, type check and tests after it (`docker-compose.dev.yml`).

## Goals / Non-Goals

**Goals:**
- Close every finding that can be closed without a downgrade.
- Make the image contents reproducible and auditable.
- Remove the paths by which a compromised package or action reaches a token or runs code at install.
- Do all of it without a lasting scan (D-03).

**Non-Goals:**
- Application code review or SAST (D-01).
- GitHub settings and SECURITY.md (D-11).
- A new required check (ADR 0018 kept).
- Replacing the personal access token (D-07).
- Pinning `postgres` (D-06).

## Decisions

1. **Closing order (D-02, D-20).** In each lockfile (`app/`, `app/migrate/`, root):
   1. `npm audit fix` without `--force` and plain updates inside the declared ranges (`minimatch` 11.x, `semver`).
   2. For what remains, an `overrides` entry with a range: `effect` `>=3.22.1 <4`, `tar` `>=8.0.2 <9`, and `minimatch` `>=11.0.10 <12` for the `^10` parents only, as a nested override under `readdir-glob`. (Implementation, 2026-12-18: after step 1, `@typescript-eslint/typescript-estree` 8.76.0 already asks for `^11.0.1`, so it needs no override.)
   3. Every override has to pass the required CI, both migration runs and the chaos run. One that breaks something is dropped and recorded instead.
   4. The npm-bundled findings of the root are recorded, not overridden.

   Rejected: `--force` (downgrades Prisma/Nuxt); exact override versions (they freeze, F-20).
2. **The record (D-21).** `docs/known-vulnerabilities.md` has one table, with a row per override or accepted finding: package, advisory, parent, reachable in the image (yes/no, with the reason), date, way out. A short paragraph explains the rule: re-check a parent's rows in each Dependabot pull request of that parent. ADR 0031 holds the rule, not the list. The file sits in `docs/` because overrides live in three `package.json` files and one place is easier to keep up to date than three.
3. **Migration tooling (D-05, D-17, D-18).**
   - `app/migrate/` has a `package.json` with `prisma` as its only dependency (exact version, the same as `@prisma/client` in `app/`), its `overrides` for `effect`, and a committed lockfile.
   - The runtime stage copies both files into `/opt/migrate` and runs `npm ci --omit=dev --no-audit --no-fund --ignore-scripts=false`. The flag says that the install scripts run here on purpose.
   - Before the install, the script `app/migrate/check-version.mjs` compares the `prisma` version of `app/migrate/package-lock.json` with `@prisma/client` of `app/package.json` and exits non-zero with both versions in the message, also when one is missing (D-27).
   - `app/.dockerignore` gets `**/node_modules`.
   - After the install, the same step removes npm, npx and corepack of the base image from the runtime image (D-31).

   Rejected: copying the CLI from the build stage (F-04).
4. **Base image (D-06, D-14).**
   - The `ARG NODE_VERSION` goes. Both `FROM` lines read `node:24-alpine@sha256:<index digest>`, the digest of the multi-arch manifest list from Docker Hub at implementation time.
   - The docker entry of `dependabot.yml` gets `prefix: "chore: docker"`, no cooldown (D-19), and keeps its Node major ignore rule.
   - Compose keeps `build: compose`.
5. **Install scripts (D-10, D-24).**
   - `app/.npmrc`, `app/migrate/.npmrc`, `.npmrc` and `chaos/.npmrc` each contain `ignore-scripts=true`. `app/migrate/.npmrc` covers host installs there, since npm does not read `app/.npmrc` for that prefix; the image does not copy it (verifier V-6).
   - `tests.yml` runs `npx prisma generate && npx nuxt prepare` after `npm ci` in `app/`, before lint (eslint imports `./.nuxt/eslint.config.mjs`).
   - The chaos type check step and `make chaos` need nothing else: `chaos/` has no install script except the macOS-only `fsevents`.
   - The dev/test container is unchanged: it already ignores scripts.
6. **Cooldown (D-25).** `cooldown: default-days: 3` for the four npm entries and github-actions.
7. **Actions (D-08).**
   - Every `uses:` in `tests.yml`, `release.yml` and `chaos.yml` becomes `owner/repo@<40-char SHA> # vX.Y.Z`. The SHA is the commit of the release tag that the current major tag points to, resolved from the GitHub API at implementation time.
   - A local reference starting with `./` (`./.github/workflows/tests.yml` in `release.yml`) stays a path (D-29).
   - The ADR 0030 skip rule matches the branch `dependabot/github_actions/` and stays valid.
8. **Release job (D-07, D-23).**
   - Both `actions/checkout` steps of `release.yml` (release and docker job) get `persist-credentials: false` (F-29). The checkout fetches with the workflow token (no `token:`); the release token is given as `GITHUB_TOKEN` to the semantic-release step only (verifier V-1). semantic-release builds its own authenticated push URL from that variable (to be proven by the dry run, D-22).
   - `npm ci` in the root is covered by `.npmrc`.
   - The step "Bootstrap version tag" and its README paragraph are removed.
9. **Dry run (D-22, D-30).** A temporary `.github/workflows/release-dry-run.yml` (`workflow_dispatch`, and a push to this branch, D-30) on this branch has two jobs:
   - **release:** the release job with the new settings and `npx semantic-release --dry-run --no-ci --branches fix/close-vulnerabilities`, GITHUB_TOKEN only.
   - **docker:** the docker build of the release job with `push: false` for amd64 and arm64.

   It is removed in the last commit before the merge.
10. **Configuration tests (D-26, D-27).**
    - `.github/tests/supply-chain.test.mjs` and `.github/tests/prisma-version.test.mjs` use `node:test` and read the files line by line, with no new dependency.
    - The step "Harness phase gate tests" of `tests.yml` becomes "Repository tests" and runs `node --test 'harness/**/*.test.mjs' '.github/tests/*.test.mjs'`. It stays inside the required job, so the required checks do not change (ADR 0018).
11. **Docs (D-12, D-16).**
    - README §Updates and the comment in `docker-compose.labels.yml` name `nicholas-fedor/watchtower`.
    - README §Releases describes the `chore: docker:` prefix, the cooldown and the record file.
    - ADR 0031 is new. ADR 0030 gets an amendment note (prefix `chore: docker:`; Prisma CLI from `app/migrate/`). ADR 0015 is extended by ADR 0031.
    - `openspec/config.yaml` (ADR 0001–0031), `docs/ARCHITECTURE.md`, and the Purpose and ADR links of the specs `security` and `development-release` follow.

## Risks / Trade-offs

- [The `tar` 8 or `minimatch` 11 override breaks `nuxt build` or the lint] → the required CI and the Docker job show it. The override is dropped and the finding recorded; both packages run only at build or lint time, not in the image (to be confirmed in the record).
- [The `effect` override breaks `prisma migrate deploy`] → both migration runs of the Docker job, plus the chaos run on arm64.
- [semantic-release cannot push without persisted credentials] → the dry run checks the auth (`git push --dry-run`). If it fails, the finding goes back to the user before the merge.
- [Dependabot does not update the digest of an unchanged tag] → it is documented only for digest pins in general. A manual check after the merge looks at the first docker pull request. If none comes, that is a new finding.
- [Close to weekly patch releases from base image digests (D-19)] → accepted by the user. Each runs the chaos workflow once and Watchtower pulls once.
- [A fresh fork without tags now starts at 1.0.0 (D-23)] → not a supported case. The spec "Only minor and patch" holds for this repository, which has tags.
- [`.npmrc` hides a needed install script in a future dependency] → the required CI fails visibly. The fix is an explicit step, never a global re-enable.

## Migration Plan

- One `fix:` pull request (D-09). After the merge the release workflow publishes a patch image with the pinned base and the new `/opt/migrate`. Users pull it as usual, with nothing to migrate.
- Rollback: revert the pull request. The previous image tags stay on ghcr.io.
- After the merge: watch the first Dependabot run for the docker digest PR, the cooldown and the SHA-pinned Actions (manual checks in `test-plan.md`).
