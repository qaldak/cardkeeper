# Tasks

Tests first (details per scenario in `test-plan.md`); each test must fail for the missing behaviour before the code task that makes it pass.

## 1. Tests first

- [x] 1.1 Unit tests for the database error classifier and the 503 mapping (D-09, D-22, D-25) in `app/tests/unit/db-errors.test.ts` and `api-errors.test.ts`; verify they fail because the classifier does not exist
- [x] 1.2 Unit tests for the configuration check (`USERS` without a valid name, invalid URLs, unset `USERS` unchanged) in `app/tests/unit/config.test.ts`; verify the new cases fail
- [x] 1.3 Unit tests for the sign-out rule and the no-answer detection (D-18) in `app/tests/unit/session-rule.test.ts`; verify they fail
- [x] 1.4 Unit tests for the locale keys `errors.database_unavailable`, `errors.no_connection`, `common.tryAgain` in both languages; verify they fail
- [x] 1.5 Offline and hang modes in `app/tests/helpers/ygo-fake.ts` and `tcgdex-fake.ts` and tests of the codes and timeouts for the card databases, the rates and the image download (D-14); verify the timeout default tests run against the current constants
- [x] 1.6 Integration test against a closed database port (D-09) and of the health endpoint with an unreachable database in `app/tests/integration/database-outage.test.ts`; verify it fails with 500 instead of 503
- [x] 1.7 Scaffold `chaos/` (package.json, tsconfig, vitest config, `chaos.env`, `compose.chaos.yml`, helpers with the project-name guard and the cleaned environment) and write the chaos cases `db-outage`, `crash`, `config` (D-03, D-06, D-15, D-16, D-17, D-21); verify `make chaos` runs and the outage cases fail on 500 / hang

> Note (user decision 2026-12-18, verification finding V-10): the "verify they fail" step of 1.1–1.7 was not observed; the code was in place before the first run against Docker and PostgreSQL. The tests assert the specified codes and pass; the gap is accepted.

## 2. Database outage on the server

- [x] 2.1 Add `app/server/lib/db-errors.ts` and the 503 branch in `toErrorResponse()` with a fixed message; verify 1.1 passes
- [x] 2.2 Set pool size and timeouts in `app/server/db.ts` (own `pg.Pool` with an `error` listener if `PrismaPg` does not pass the options on); verify 1.6 passes
- [x] 2.3 Give `app/server/api/health.get.ts` its own 3 s limit; verify the health part of 1.6 passes

## 3. Configuration check at startup

- [x] 3.1 Extend `loadConfig()` (`USERS` set without a valid name, URL variables) and add the plugin `app/server/plugins/00.config.ts`; correct the comment in `users.ts`; verify 1.2 passes and `make test` stays green

## 4. Interface

- [x] 4.1 Add `app/shared/utils/session.ts` (`signsOut`, `isNoAnswer`) and use it in `useAuth`, `auth-watch.client.ts` and `useApiError`; verify 1.3 passes
- [x] 4.2 Add the texts in `de.json` and `en.json`; show the code text in `pages/index.vue` and `error.vue`, with "try again" for `database_unavailable`; verify 1.4 passes and `make lint` / `make typecheck` are green

## 5. Chaos test level and CI

- [x] 5.1 Add the target `chaos` to the `Makefile`; verify `make chaos` passes all chaos cases locally and leaves no container, volume or image of `cardkeeper-chaos`
- [x] 5.2 Add `.github/workflows/chaos.yml` (triggers, label condition, draft condition, matrix amd64/arm64, 15 min, logs on failure) and check that the arm64 runner is available for the repository; verify with `actionlint` or a manual run that the workflow is valid (2026-12-18, PR #108: runs on amd64 and arm64, label rule and skipped runs as intended, not a required check; actionlint not installed)
- [x] 5.3 Add the type check of `chaos/` to the required job in `tests.yml` and the `/chaos` entry to `.github/dependabot.yml`; verify `docker compose … config` and the YAML parse

## 6. Documentation

- [x] 6.1 Update README (§Intro exception for `make chaos`, §Development, §Tests, behaviour on a database outage), `docs/development.md`, the Makefile comment and `docs/ARCHITECTURE.md` (test levels); verify every documented command runs as written (2026-12-18: ARCHITECTURE.md has no section on test levels; it got a row under cross-cutting topics that links the specs and ADR 0028)
- [x] 6.2 Run `openspec validate add-chaos-tests --strict` and `openspec validate --specs --strict`; verify both pass

## 7. Integration checks

- [x] 7.1 Run `make test`, `make lint`, `make typecheck` and `make chaos`; verify all pass (2026-12-18: `make test` run with an own project and `nuxt prepare` because of F-27, see test-plan.md § Runs)
- [x] 7.2 Do the manual checks of `test-plan.md` (texts de/en, desktop and mobile Safari, long export on the Pi); record the result there

## Workflow follow-up

- After the merge: `/opsx:archive`, then add ADR 0028 to the Purpose links of the specs `operations` and `development-release` and set ADR 0028 to Accepted.
