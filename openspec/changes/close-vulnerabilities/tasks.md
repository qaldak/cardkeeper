# Tasks

Tests first: the scenarios are checked by CI jobs, by a check step in the Dockerfile, by a unit test of the harness kind where one fits, and by manual checks (`test-plan.md`, phase 4 fills in the details).

## 1. Tests first

- [x] 1.1 Write `.github/tests/supply-chain.test.mjs` and `.github/tests/prisma-version.test.mjs` as `test-plan.md` lists them, and see them fail for the right reason (D-26, D-27)
- [x] 1.2 `tests.yml`: the step "Harness phase gate tests" becomes "Repository tests" and also runs `.github/tests/*.test.mjs` (D-26)
- [x] 1.3 Write the manual checks into `test-plan.md`: image scan with Grype and `npm audit` per lockfile (D-04, D-28), release dry run (D-22), multi-arch build, and the checks after the merge (docker digest PR, cooldown, SHA updates)

## 2. Image

- [x] 2.1 Create `app/migrate/package.json` (only `prisma`, same exact version as `@prisma/client`) and its lockfile; add `**/node_modules` to `app/.dockerignore` (D-05, D-17)
- [x] 2.2 Runtime stage: `app/migrate/check-version.mjs` (D-27), then `npm ci --omit=dev --no-audit --no-fund --ignore-scripts=false` in `/opt/migrate` from `app/migrate/` (D-05, D-17, D-18)
- [x] 2.3 Remove `ARG NODE_VERSION`; pin both `FROM` lines to `node:24-alpine@sha256:<index digest>` (D-06, D-14)
- [x] 2.4 Runtime stage: remove npm, npx and corepack after the install of `/opt/migrate`; rule in S (D-31)

## 3. Dependencies

- [x] 3.1 `app/`: `npm audit fix` without `--force`, then range overrides for what remains (`effect`, `tar`, `minimatch` under `readdir-glob`); drop an override that breaks a check (D-02)
- [x] 3.2 `app/migrate/`: override for `effect`; root: `npm audit fix` without `--force` (`semver`) (D-02)
- [ ] 3.3 Write `docs/known-vulnerabilities.md` with the rule and one row per override and accepted finding, including the OS packages of the image scan (D-20, D-21)

## 4. Install scripts

- [x] 4.1 Add `.npmrc` with `ignore-scripts=true` to `app/`, the root and `chaos/` (D-24)
- [x] 4.2 `tests.yml`: call `npx prisma generate && npx nuxt prepare` after `npm ci` in `app/` (D-24)

## 5. Dependabot and workflows

- [x] 5.1 `dependabot.yml`:
  - new entry `/app/migrate` (`chore: npm`, Prisma group)
  - docker prefix `chore: docker`
  - `cooldown: default-days: 3` for the npm entries and github-actions
  - comments in step with ADR 0030/0031 (D-05, D-06, D-19, D-25)
- [x] 5.2 Pin every action in `tests.yml`, `release.yml` and `chaos.yml` by full commit SHA with a version comment; local `./` references stay (D-08, D-29)
- [x] 5.3 `release.yml`: `persist-credentials: false` on both checkouts (F-29); token only for the semantic-release step; remove the bootstrap tag step (D-07, D-23)
- [x] 5.4 Add the temporary `.github/workflows/release-dry-run.yml` (D-22)

## 6. Documentation

- [ ] 6.1 Set the status of ADR 0031 after the review. Check the ADR 0030 amendment note (D-16).
- [x] 6.2 Update the docs:
  - README §Releases: prefixes, cooldown, record file; bootstrap paragraph removed
  - README §Updates and `docker-compose.labels.yml`: Watchtower fork (D-12, D-23)
- [x] 6.3 Update the references:
  - `openspec/config.yaml` (ADR 0001–0031)
  - `docs/ARCHITECTURE.md`
  - Purpose and ADR links of the specs `security` and `development-release`

## 7. Checks

- [x] 7.1 Run `make lint`, `make typecheck`, `make test`, and `openspec validate close-vulnerabilities --strict` plus `openspec validate --specs --strict`
- [ ] 7.2 Push the branch, run the required CI, the chaos run and the dry run workflow; do the manual checks; record the results in `test-plan.md`
- [ ] 7.3 Remove `.github/workflows/release-dry-run.yml` in the last commit before the merge (D-22)

## Workflow follow-up

- After the merge: watch the first Dependabot run (docker digest pull request, cooldown, SHA-pinned Actions), then `/opsx:archive` and set ADR 0031 to Accepted.
