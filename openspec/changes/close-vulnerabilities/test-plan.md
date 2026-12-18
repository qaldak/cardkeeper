# Test plan: close-vulnerabilities

Levels used:
- **config:** new `node:test` files under `.github/tests/`, which read the repository files line by line (D-26, D-27). They run in the required job "Lint, type check and tests", in the step "Repository tests" next to the phase gate tests. This level is new: the project had no test of workflows, Dependabot or the Dockerfile so far (F-27). Each rule is a function, tested on inline negative fixtures and then run on the real files.
- **CI:** the existing required jobs of `tests.yml` (app, Docker image build with both migration runs, Compose validation) and the chaos workflow on amd64 and arm64.
- **manual:** the one-off proof of D-04 (audit, image scan), the release dry run of D-22, and the checks after the merge.

Files: `S` = `.github/tests/supply-chain.test.mjs`, `P` = `.github/tests/prisma-version.test.mjs`.

## Scenarios

| Spec → requirement → scenario | Level | Test file | Cases | Decisions | Status |
|---|---|---|---|---|---|
| security → Known vulnerabilities are closed where possible → Transitive package without a fixed parent | CI, manual | `tests.yml` (app, docker), `chaos.yml`; M-1, M-7 | overrides with ranges: `effect` `>=3.22.1 <4` in `app/` and `app/migrate/`, `tar` `>=8.0.2 <9`, nested `minimatch` `>=11.0.10 <12` under `readdir-glob` (`@typescript-eslint/typescript-estree` 8.76.0 already asks for `^11.0.1` after `npm audit fix`); `npm ls` shows only fixed versions; lint, type check, tests, both migration runs and chaos on both architectures pass; an override that breaks a check is dropped and recorded instead | D-02, D-20 | passing |
| security → … → Only a downgrade would fix it | manual (command) | `git diff main` (Commands) | `prisma`, `@prisma/client` and `nuxt` are not lower than on `main`; no `npm audit fix --force` | D-02 | passing |
| security → … → Package manager of the base image | config, CI, manual | S; `tests.yml` (docker), `chaos.yml`; M-2 | S: the runtime stage removes `/usr/local/lib/node_modules/npm`, `…/corepack`, `/usr/local/bin/npm`, `npx`, `corepack` after the install of `/opt/migrate`; a fixture that keeps `npx` or removes it in another stage fails. CI: both migration runs and chaos still pass. M-2 (again): no npm package of the base image is reported | D-31 | passing |
| security → … → OS package of the image | config, manual | S; M-2 | S: `app/Dockerfile` has no `apk upgrade`; M-2: no high or critical Alpine finding that the pinned digest does not fix and the record does not hold | D-20, D-28 | passing |
| security → Vulnerabilities that stay open are recorded and re-checked → Vulnerability without a fix | config, manual | S; M-3 | S: every `overrides` key, nested ones too, in `app/package.json`, `app/migrate/package.json` and `package.json` has a row in `docs/known-vulnerabilities.md`; a fixture with an unrecorded override fails. M-3: every finding of M-1 and M-2 that stays open has a row with package, advisory, parent, reachable (with reason), date and way out; the root findings bundled in `npm` are recorded | D-02, D-21 | passing |
| security → … → Parent fixes it | manual (after merge) | M-12 | the next Prisma update re-checks the `effect` rows; if Prisma no longer needs `effect` 3.20.0, the override and its row go in that pull request and S still passes | D-21 | planned |
| development-release → Dependency updates → Dev update | config | S | `/app` keeps `prefix-development: "build: npm-dev"`; `.releaserc.json` keeps `build` without a release | (unchanged) | passing |
| development-release → Dependency updates → Chaos package | config | S | `/chaos` has prefix `build: npm-chaos` | (unchanged), D-25 | passing |
| development-release → Dependency updates → Base image | config, manual (after merge) | S; M-10 | S: docker entry prefix `chore: docker`, Node major still ignored; `.releaserc.json` gives `chore` a patch. M-10: the first docker pull request is titled `chore: docker: …`, updates both `FROM` lines, and its merge gives a patch release | D-06, D-14 | written |
| development-release → Dependency updates → Migration tooling | config, manual (after merge) | S; M-12 | S: entry `/app/migrate` with prefix `chore: npm` and the Prisma group. M-12: Dependabot opens a `chore:` pull request for `app/migrate/` | D-05, D-17 | written |
| development-release → Chaos runs for dependency updates → Runtime update | manual (after merge) | M-10 | a `chore: docker:` pull request runs chaos on amd64 and arm64; the job condition of `chaos.yml` is unchanged (Commands: diff shows only SHA pins) | D-16 | planned |
| development-release → Chaos runs … → Development tooling, Release tooling, GitHub Actions, Icons and fonts, Label on a skipped update | none (unchanged) | M-5 to M-9 of `archive/2026-12-18-limit-chaos-runs-for-dependabot/test-plan.md` | the condition is not changed; only the SHA pins of `chaos.yml` change (Commands: diff) | (unchanged) | planned |
| development-release → Chaos runs … → Prisma | manual (after merge) | M-12 | the Prisma branch of `app/migrate/` contains `prisma`, so chaos runs | D-05, D-16 | planned |
| development-release → Chaos runs … → Pull request of a person | manual | M-7 | the pull request of this change runs chaos on both architectures | (unchanged) | passing |
| development-release → Cooldown for version updates → Fresh npm release | config, manual (after merge) | S; M-11 | S: `cooldown` with `default-days: 3` on `/app`, `/app/migrate`, `/`, `/chaos` and github-actions. M-11: no npm or Actions pull request of the next run proposes a version younger than 3 days | D-25 | written |
| development-release → Cooldown … → New base image digest | config, manual (after merge) | S; M-10 | S: docker and docker-compose have no `cooldown`. M-10: the digest pull request comes in the first weekly run after a new digest | D-19 | written |
| development-release → Install scripts switched off → Install in CI | config, CI | S; `tests.yml` (app) | S: `app/.npmrc`, `app/migrate/.npmrc`, `.npmrc`, `chaos/.npmrc` hold `ignore-scripts=true`; a missing file or `false` fails; `tests.yml` runs `npx prisma generate` and `npx nuxt prepare` after `npm ci` and before lint. CI: lint, type check, tests pass; the log of `npm ci` shows no `> postinstall` (M-7) | D-10, D-24 | passing |
| development-release → Install scripts … → Chaos tests on the host | config, manual | S; M-8 | S: `chaos/.npmrc`. M-8: `npm --prefix chaos config get ignore-scripts` gives `true`, `make chaos` passes on the host | D-24 | passing |
| development-release → Install scripts … → Prisma CLI of the image | config, CI | S; `tests.yml` (docker), `chaos.yml` | S: the only `--ignore-scripts=false` is the `npm ci` in `/opt/migrate` of the runtime stage. CI: "All migrations have been successfully applied", then "No pending migrations to apply"; chaos on arm64 (wrong password still ends with P1000) | D-18 | passing |
| development-release → Base image pinned by digest → Both architectures | config, manual | S; M-6 | S: both `FROM` lines read `node:24-alpine@sha256:<64 hex>` with the same digest; no `ARG NODE_VERSION`; a fixture with two digests fails. M-6: `docker buildx imagetools inspect` shows linux/amd64 and linux/arm64 under that digest; the dry run builds both | D-06, D-14 | passing |
| development-release → Base image pinned by digest → Database image | config | S | `docker-compose.yml` names `postgres:16-alpine` without `@sha256` | D-06 | passing |
| development-release → Migration tooling from its own lockfile → Versions differ | config, manual | P; M-4 | P: lock 7.10.2 against client 7.10.1 exits non-zero naming both; `prisma` missing in the lock and `@prisma/client` missing each fail; a lockfile v3 entry `packages["node_modules/prisma"]` is read. M-4: a real build with a changed version stops at the check | D-17, D-27 | passing |
| development-release → Migration tooling … → Versions equal | config, CI | P; S; `tests.yml` (docker) | P: equal versions exit 0. S: the real files are equal, so a drift fails before the Docker build. CI: both migration runs | D-05, D-17 | passing |
| development-release → Actions pinned by commit → Workflow files | config | S | every `uses:` not starting with `./` is `owner/repo[/path]@<40 hex> # v…`; `./.github/workflows/tests.yml` passes; fixtures with `@v7`, a short SHA, a SHA without comment, or the comment on the next line fail; the temporary dry-run workflow is checked too while it exists | D-08, D-29 | passing |
| development-release → Actions pinned by commit → Update of an action | manual (after merge) | M-13 | the first github-actions pull request changes SHA and comment together; S passes on it; chaos is skipped | D-08 | planned |
| development-release → Release token only for the release step → Install of the release tooling | config, manual | S; M-5 | S: every `actions/checkout` in `release.yml` has `persist-credentials: false`; `RELEASE_TOKEN` appears only in the env of the semantic-release step, the checkout fetches with the workflow token (verifier V-1; the dry run of M-5 used the same checkout); no step "Bootstrap version tag". M-5: after the checkout `git config --get-regexp 'http\..*\.extraheader'` prints nothing, `npm config get ignore-scripts` gives `true` | D-07, D-23, F-29 | passing |
| development-release → Release token only … → Release | manual | M-5; M-9 | M-5: the dry run shows that semantic-release may push, with the token only in its env. M-9: the merge of this change gives the release commit, the tag and the image for both architectures. The dry run skips `npm version` in `app/`, so only M-9 proves it under `app/.npmrc` | D-07, D-09, D-22 | planned |

## Existing tests that change

| Test | Change | Reason |
|---|---|---|
| `tests.yml`, step "Harness phase gate tests" | renamed "Repository tests"; also runs `.github/tests/*.test.mjs` | D-26 |
| `tests.yml`, job app | a new step `npx prisma generate && npx nuxt prepare` after `npm ci`, because `postinstall` no longer runs | D-24 |
| `tests.yml`, docker job "Start image and run the migrations" | unchanged; now proves the CLI from `app/migrate/` | D-05 |
| `chaos/tests/stack/*.test.ts` | unchanged; `config.test.ts` still expects P1000 from the CLI in `/opt/migrate` | D-05, D-18 |
| `harness/hooks-handlers/phase-gate.test.mjs` | unchanged | — |

No test is removed. No existing test reads the Dockerfile, `dependabot.yml`, the workflows or `.npmrc` (searched `app/tests`, `chaos/tests`, `harness/`).

## Commands

```sh
make lint
make typecheck
make test
node --test 'harness/**/*.test.mjs' '.github/tests/*.test.mjs'
python3 -c "import yaml,sys; [yaml.safe_load(open(f)) for f in sys.argv[1:]]" .github/dependabot.yml .github/workflows/*.yml
docker build --target runtime -t cardkeeper:ci app
npm --prefix app ls effect tar minimatch --all
npm --prefix app/migrate ls effect --all
git diff main -- app/package.json             # prisma, @prisma/client, nuxt not lower than on main (D-02)
git diff main -- .github/workflows/chaos.yml  # only SHA pins, job condition unchanged (D-16)
openspec validate close-vulnerabilities --strict
openspec validate --specs --strict
```

Results on 2026-12-18:
- Repository tests: 37 passed locally after D-31, 38 after the verifier fixes (V-6 adds `app/migrate/.npmrc`).
- Lint, type check, tests and the Docker build: passed in the required CI of pull request #133 (run 50400192420) instead of `make`; the session had no Docker.
- No downgrade: `prisma`, `@prisma/client` 7.10.1 and `nuxt` 4.7.1, as on `main`.
- `chaos.yml` diff: only the SHA pins.
- OpenSpec: `openspec` is not installed on the host, so both validations ran as `npx @fission-ai/openspec@2.4.1` with `OPENSPEC_TELEMETRY=0`. Change valid; specs 18 of 18 passed.

## Manual checks

| Check | Steps | Expected | Done |
|---|---|---|---|
| M-1 npm audit | `npm --prefix <dir> audit --audit-level=high` for `app`, `app/migrate`, `.`, `chaos`; note the counts with and without `--omit=dev` | no high or critical finding that is neither fixed nor in `docs/known-vulnerabilities.md` | yes, 2026-12-18 (lockfiles of this branch): `app` 0 (before: 19, 4 high), `app/migrate` 0, `chaos` 0, root 16 (2 high, 14 moderate; before: 17), all inside the `npm` bundled by `@semantic-release/npm` and recorded |
| M-2 Image scan | `docker save cardkeeper:ci -o "$TMPDIR/cardkeeper.tar"`, then `docker run --rm -v "$TMPDIR/cardkeeper.tar:/image.tar:ro" anchore/grype@sha256:<digest> docker-archive:/image.tar --fail-on high`, with no Docker socket; note the digest used | no high or critical finding (OS packages and `/opt/migrate`) that is neither fixed nor recorded | first run 2026-12-18 (user, local; `anchore/grype@sha256:4a04a5aa499cf7b31034a7a64adc098d642ab35b76535db878503dfacf8e9a77`, image before D-31): no finding in `/opt/migrate` or the app; `tar` 7.5.22, `glob` 13.0.6, `minimatch` 10.2.5 of the npm in the base image (F-31 → D-31, removed); `busybox`, `busybox-binsh`, `ssl_client` 1.38.0-r9 with 3 high and 1 medium CVE (F-32, recorded). Second run 2026-12-18 (user, local, same scanner digest, image of fa08f59 with D-31): only the 4 busybox CVEs of F-32 (3 high, 1 medium) on `busybox`, `busybox-binsh`, `ssl_client` 1.38.0-r9, all recorded; no npm package, nothing in `/opt/migrate` or the app |
| M-3 Record complete | compare the results of M-1 and M-2 with `docs/known-vulnerabilities.md` | every finding that stays open has a row with all six columns | yes, 2026-12-18: npm findings of M-1 (3 overrides, 3 accepted bundled packages) and the 4 busybox CVEs of M-2 are in `docs/known-vulnerabilities.md` with all six columns; the bundled npm of the base image is removed (D-31) |
| M-4 Version check in the build | set `prisma` in `app/migrate/package-lock.json` to another version, run `docker build --target runtime app`, then revert | the build stops at the check, and the message names both versions | yes, 2026-12-18 (user, local): the build stopped at step `runtime 4/10` with "Error: The Prisma CLI 7.10.2 of app/migrate/package-lock.json differs from @prisma/client 7.10.1 of app/package.json"; lockfile reverted |
| M-5 Release dry run | `release-dry-run.yml` runs on the push to the branch (D-30) | job release passes; `extraheader` is empty after the checkout; `ignore-scripts` is `true`; semantic-release confirms push access and names the next version | yes, 2026-12-18: run 50399141576 on f2085e2 passed; the extraheader check (fails on credentials) and the `ignore-scripts` check passed, and semantic-release `--dry-run` passed with the GITHUB_TOKEN only, so its push-access check passed. The log was not read (it needs a GitHub login), so the next version is not confirmed |
| M-6 Multi-arch build | job docker of the dry run; `docker buildx imagetools inspect node:24-alpine@sha256:<digest>` | amd64 and arm64 build with the pinned digest; both platforms listed | yes, 2026-12-18: run 50399141576, job docker passed: `imagetools inspect` of the pinned digest and the build for linux/amd64 and linux/arm64 without push (log not read, see M-5) |
| M-7 Pull request | open the pull request of this change | the three required checks pass; chaos runs and passes on amd64 and arm64; the `npm ci` log shows no `> postinstall` | yes, 2026-12-18: pull request #133 on f89853a, and again on fa08f59 (D-31): Tests passed, Chaos run 50405261410 on the label `chaos` passed on amd64 and arm64; Tests run 50400192420 (lint, type check and tests; Docker image build with both migration runs; Compose validation) and Chaos run 50400192630 (amd64, arm64) passed. The `npm ci` log was not read (needs a GitHub login), so "no `> postinstall`" is not confirmed; `npm config get ignore-scripts` gives `true` for `app/` (M-8) |
| M-8 Host install | on the developer host: `npm --prefix chaos config get ignore-scripts`, the same for `app` and `.`, then `make chaos` | `true` three times; `make chaos` passes | yes, 2026-12-18: `true` three times; `make chaos` on the host passed, 15 of 15 tests (user, local; host has Node 22.23.4, so npm warned EBADENGINE for `node >=24`) |
| M-9 First release (after merge) | merge this change | `release: 0.29.6` commit and tag `v0.29.6`; `app/package.json` bumped; the image for amd64 and arm64 is on ghcr.io | no |
| M-10 Docker digest update (after merge) | the first Dependabot docker pull request | titled `chore: docker: …`; both `FROM` lines are changed; chaos runs on both architectures; its merge gives a patch release. If none comes within two weekly runs after a new `node:24-alpine` digest, that is a new finding (design, Risks) | no |
| M-11 Cooldown (after merge) | the next weekly Dependabot run | no npm or Actions pull request for a version published less than 3 days before | no |
| M-12 Prisma update (after merge) | the next Prisma update | one pull request each for `/app` and `/app/migrate`; the Docker job of each one alone fails, naming both versions (D-17); together they pass; chaos runs (branch contains `prisma`); the `effect` rows of the record are re-checked | no |
| M-13 Actions update (after merge) | the first github-actions pull request | SHA and version comment changed together; S passes; chaos is skipped | no |

`release-dry-run.yml` is removed after M-5 and M-6, in the last commit before the merge (D-22).

## Exit criteria

- Every scenario row is `passing`.
- Every command above passes.
- M-1 to M-8 are done before the merge. M-9 to M-13 can only happen after the merge and stay open at the merge. They are done before `/opsx:archive` and before ADR 0031 is set to Accepted (tasks.md, Workflow follow-up).

Confirmed by the user as complete on 2026-12-18.

## Verification (2026-12-19)

Verifier report: PASS, no blocking finding. All six non-blocking findings are fixed in 89cf84d:
- V-1: the release checkout no longer gets the release token.
- V-2: ADR 0031 cites D-01 to D-31.
- V-3: ADR 0031 renders the instruction in English.
- V-4: the test count is updated.
- V-5: D-16 names M-10 for the archived M-7.
- V-6: `app/migrate/.npmrc` is added.

The required CI of 89cf84d (run of the Tests workflow) passed. Not re-checked by the verifier: the CI job logs (they need a GitHub login), and M-2 and M-4 (done by the user). M-9 to M-13 follow after the merge.

