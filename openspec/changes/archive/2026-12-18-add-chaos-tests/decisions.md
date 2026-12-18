# Decisions: add-chaos-tests

Every decision of this change, with its origin and what it affects. Significant ones also get an ADR in `docs/adr/` (phase 3).

## D-01: Chaos tests plus the small fixes they need

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-01)
- **Decision:** The change adds chaos tests and, in the same change, the behaviour fixes decided in this challenge (D-02 ff.), so that every chaos test has a defined expected result. Release type `feat:` (minor).
- **Rejected alternatives:** tests of today's behaviour only (gaps documented as known limits); tests now and fixes as separate follow-up changes.
- **Affects:**
  - Requirements: development-release → Tests: modified; further requirements per D-02 ff.
  - ADRs and earlier decisions: none by itself
  - Tests: added (chaos tests)

## D-02: Database outage: 503 `database_unavailable`, the user stays signed in

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-02)
- **Decision:** When the database is not reachable, the API answers 503 with the code `database_unavailable`, which the interface shows with its own text in German and English. A signed-in user stays signed in and on the page: only a 401 counts as signed out (as the rule in app/app/plugins/auth-watch.client.ts already says). When the database is back, the app works again without a new login.
- **Rejected alternatives:** a dedicated "service unavailable" page; keeping today's behaviour (500 `internal_error`, redirect to the login page, general message).
- **Affects:**
  - Requirements: user-interface → Error translation: modified (new code); users-access (expired session / redirect to the login): modified (only 401 signs out); operations → Health endpoint: modified (answer while the DB is down); new requirement for the behaviour on a database outage
  - ADRs and earlier decisions: none revised
  - Tests: added (integration: DB unreachable → 503 code; unit: error mapping, `useAuth` keeps the user on non-401); app/tests/unit/api-errors.test.ts changed

## D-03: Automatic restart only after a crash of the process

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-03)
- **Decision:** The chaos test kills the node process of the app hard from outside (`kill -9`, like a crash or an OOM kill) and expects the container to run again and `/api/health` to answer 200. It is documented that `docker kill`/`docker stop` (a manual stop) and an `unhealthy` status do not restart the container under `restart: unless-stopped`. No new component. Assumption to be confirmed by the test itself: the Docker restart behaviour described in F-03.
- **Rejected alternatives:** restart on `unhealthy` through a watchdog container (new component, ADR, RAM on the Pi, Docker socket); restart on `unhealthy` through `init: true` and a self-terminating healthcheck.
- **Affects:**
  - Requirements: operations → Self-hosted in containers or a new requirement "Restart after a crash": added
  - ADRs and earlier decisions: none revised
  - Tests: added (container level)

## D-04: Container chaos tests: `make chaos` and a non-required CI workflow on PR creation

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-07 in round 2, after the user's follow-up question "beim Erstellen eines PRs … Immer ist nicht nötig")
- **Decision:** The container-level chaos tests run (1) locally through a new target `make chaos` on the Docker host and (2) in a new CI workflow `.github/workflows/chaos.yml`, triggered by `pull_request` of the types `opened`, `reopened`, `ready_for_review`, by adding the label `chaos` to a PR, and manually (`workflow_dispatch`). They never run on every commit. The workflow is not a required check. They always use their own project name and container prefix (`cardkeeper-chaos`) and never touch the real installation.
- **Rejected alternatives:** extending the required `docker` job in tests.yml (slows every PR and release); a stage in the release workflow (blocks every release, also Dependabot merges); local only; on every PR commit.
- **Affects:**
  - Requirements: development-release → Continuous integration: modified (chaos workflow, not required); development-release → Development without a host installation: modified (`make chaos`); development-release → Tests: modified (chaos tests)
  - ADRs and earlier decisions: ADR 0018 kept (three required checks unchanged); ADR 0022 kept (chaos uses its own prefix); new ADR for chaos tests at container level (new test level, new workflow)
  - Tests: added (container level)

## D-05: Bad configuration: clear abort at startup, restart loop accepted

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-05)
- **Decision:** An invalid value of an environment variable and wrong database credentials end the container with an understandable message in the log; the resulting restart loop under `restart: unless-stopped` is accepted and documented. The check of the configuration becomes an explicit step at startup that does not depend on the order of the Nitro plugins. `USERS` without any valid name (e.g. `USERS=,`) and invalid URL variables (`YGOPRODECK_API_URL`, `TCGDEX_API_URL`, `EXCHANGE_RATE_API_URL`) are rejected too. Missing mandatory values stay refused by Compose before the start (`${…:?}`).
- **Rejected alternatives:** abort without loop through another restart policy (would change D-03); testing today's behaviour only.
- **Affects:**
  - Requirements: operations → Check of the configuration at startup: modified (USERS, URLs, explicit step, wrong DB credentials)
  - ADRs and earlier decisions: none revised
  - Tests: added (unit: config; container: start with bad env); app/tests/unit/config.test.ts changed (the case `USERS: ''` → `[]`, if it covers the empty list)

## D-06: Database outage cases: stopped, paused, restarted; recovery without app restart

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-04)
- **Decision:** The chaos tests cover a stopped, a paused (unreachable, no answer) and a restarted database. In each case the API answers 503 `database_unavailable` (D-02) instead of hanging; a connection timeout is set for that. When the database is back, the app works again within 30 seconds without a restart of its own.
- **Rejected alternatives:** stopped and back only, without a timeout; accepting an app restart after a DB outage.
- **Affects:**
  - Requirements: new requirement for the behaviour on a database outage (operations): added
  - ADRs and earlier decisions: ADR 0003 extended (connection timeout of the database client)
  - Tests: added (container level: three cases)

## D-07: Display of errors: automatic checks at API level, visible text by hand

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-08)
- **Decision:** The tests check automatically the API status, `data.code`, the translation key in German and English and the logic of `useAuth` (unit test). The visible text (desktop, mobile Safari) is a manual check in `test-plan.md`. No browser test tool.
- **Rejected alternatives:** introducing Playwright (new dependency with ADR, heavy for the CI and the Pi).
- **Affects:**
  - Requirements: none
  - ADRs and earlier decisions: none
  - Tests: unit and integration tests; manual checks in test-plan.md

## D-08: Timeouts of the database client: 5 s connect, 30 s query

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-09)
- **Decision:** The database client of the app gets a connect timeout of 5 seconds and a query timeout of 30 seconds. A paused database therefore leads to 503 `database_unavailable` after at most 30 seconds instead of a hanging request; healthy queries up to 30 seconds (large CSV export, overview on the Pi) stay possible. Refines D-06 ("a connection timeout is set").
- **Rejected alternatives:** connect timeout only (a paused DB hangs until resumed); one short timeout for both (risk for large exports and overviews, ADR 0013, ADR 0014).
- **Affects:**
  - Requirements: operations → new requirement for the database outage: values of the timeouts
  - ADRs and earlier decisions: ADR 0003 extended (timeouts of the database client, noted in the new ADR); D-06 refined
  - Tests: added (container: paused DB → 503 within the limit)

## D-09: Recognising "database not reachable" by a fixed list of error codes

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-10)
- **Decision:** The server maps an error to 503 `database_unavailable` when an error along its `cause` chain carries one of a fixed list of connection error codes: Prisma P1001, P1002, P1008, P1017; PostgreSQL 57P01, 57P03, 53300; Node ECONNREFUSED, ENOTFOUND, EAI_AGAIN, ECONNRESET, ETIMEDOUT; and the timeout errors of the pg client (D-08). The answer always carries a fixed message without host, user or driver text. An integration test in the required CI runs against a real closed port, so that an update of Prisma or pg that changes the error shapes fails the required check. Any other error stays 500 `internal_error`. The exact shapes of Prisma 7 / @prisma/adapter-pg errors are an assumption until that test confirms them.
- **Rejected alternatives:** a `SELECT 1` probe on every unknown error; every unknown DB error as 503 (hides real bugs).
- **Implementation note (derived 2026-12-18 from the published sources of @prisma/adapter-pg 7.10.1, @prisma/client 7.10.1, pg 8.23.1 and pg-pool):** the adapter maps `ENOTFOUND`/`ECONNREFUSED` to the kind `DatabaseNotReachable` (P1001), `ECONNRESET` to `ConnectionClosed` (P1017), `ETIMEDOUT` to `SocketTimeout` (P1008), `53300` to `TooManyConnections` (P2037, the Prisma form of `53300`), `28P01` to `AuthenticationFailed` (P1000, stays 500); other PostgreSQL codes such as `57P01` come as kind `postgres` with `originalCode` (P2039, or P2010 for raw queries such as the health check), with the adapter error in `meta.driverAdapterError`. Errors it does not know (`EAI_AGAIN`, pg's "timeout expired", "timeout exceeded when trying to connect", "Query read timeout", "Connection terminated unexpectedly") are passed on unchanged. The classifier therefore also reads `meta.driverAdapterError.cause.kind` / `originalCode` and these messages; the list is the same set of failures as above. The adapter attaches its own `error` listener to the pool (F-11: an idle connection that the database drops does not end the process) and takes a `pg.PoolConfig` directly (design decision 2).
- **Amendment (user decision 2026-12-18, verification finding V-7):** the list also contains PostgreSQL `57P02` (crash shutdown), the crash variant of `57P01`; it is an outage as well and answers 503.
- **Affects:**
  - Requirements: user-interface → Error translation: modified (D-02); security requirement on not leaking details: kept
  - ADRs and earlier decisions: none revised
  - Tests: added (unit: classification incl. cause chain; integration: closed port); app/tests/unit/api-errors.test.ts changed

## D-10: Reload or first open during the outage: error page with the DB text and "try again"

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-12)
- **Decision:** When a page is loaded afresh (server-side rendering, reload, first open) while the database is not reachable, a signed-in user sees the error page with the text for `database_unavailable` and a button "try again" that loads the page again (instead of the back button to `/`). The session cookie stays valid; the user is not sent to the login page. The alert of the overview and the error page read the error code instead of always showing the general text. The login page works as before and shows the DB text when the login fails with 503.
- **Rejected alternatives:** treating an unknown user plus 503 as signed out (login page); leaving reload and the error page as they are.
- **Affects:**
  - Requirements: user-interface → Error page: modified (DB text, "try again"); users-access → Pages lead to the sign-in without a login: modified (a 503 while asking for the session does not lead to the sign-in)
  - ADRs and earlier decisions: none revised
  - Tests: added (unit: sign-out rule; manual: reload during the outage, de/en, mobile)

## D-11: The container chaos tests are written with Vitest and run on the host

- **Status:** accepted (details in round 4)
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-15)
- **Decision:** The container chaos tests are TypeScript tests with Vitest that run on the Docker host (locally through `make chaos`, in CI on the runner) and drive the stack through the Docker CLI and the published port of the chaos stack. This needs Node on the host for this target.
- **Rejected alternatives:** a POSIX shell script with `docker exec <app> wget` (Docker only on the host); a runner container with the Docker socket (root on the host).
- **Affects:**
  - Requirements: development-release → Development without a host installation: modified ("only Docker on the host" gets an exception for `make chaos`)
  - ADRs and earlier decisions: new ADR for the chaos test level (D-04) records this
  - Tests: added (container level, Vitest)

## D-12: Chaos tests in an own package `chaos/`

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to the follow-up question to F-15)
- **Decision:** The container chaos tests live in a new directory `chaos/` at the repository root with its own small `package.json` (Vitest and TypeScript only). `make chaos` needs Node 24 and Docker on the host and installs only these packages. The exception "Node on the host" applies only to `make chaos`; `make dev`, `make test`, `make lint` and `make typecheck` stay container-only.
- **Rejected alternatives:** a third Vitest project in `app/` (all app dependencies including Prisma on the host); a POSIX shell script.
- **Affects:**
  - Requirements: development-release → Development without a host installation: modified (exception for `make chaos`)
  - ADRs and earlier decisions: new ADR for the chaos test level records this; D-11 refined
  - Tests: added (`chaos/`)

## D-13: Configuration check as worded in D-05; documented exceptions

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-16: "D-05 as worded"); the reading of unset vs. empty `USERS` and the level of the URL test are derived (see below)
- **Decision:** The startup check opens no database connection. With `SKIP_MIGRATIONS=1` and wrong database credentials the app starts and every request fails; this exception is documented. An unset `USERS` stays a warning as today. Derived from D-05 and the option text: a `USERS` that is set but contains no valid name (e.g. empty or `,`) is rejected; the URL variables are checked by unit tests only, because the production stack does not pass them on (operations → Further variables of the app).
- **Rejected alternatives:** a DB login in the startup check, rejecting an unset `USERS` too.
- **Affects:**
  - Requirements: operations → Check of the configuration at startup: modified (with the exceptions)
  - ADRs and earlier decisions: D-05 refined
  - Tests: app/tests/unit/config.test.ts: case `USERS: ''` changed (rejected); "uses documented defaults" (unset `USERS`) unchanged

## D-14: Network loss to external services: offline and hang modes in the fakes, a text for "no connection"

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-06/F-19)
- **Decision:** The existing fakes of YGOPRODeck and TCGdex and the tests of the exchange-rate service and the image download get an offline mode (connection refused) and a hang mode (no answer). Tests check the error codes (`upstream_unreachable`, rate and image behaviour as specified) and that the timeouts (10 s card databases, 5 s rates, 15 s images) end the request, deterministically in `make test` and the required CI. The interface gets a new text in German and English for "no connection to the app" when a request of the browser gets no answer at all.
- **Rejected alternatives:** fakes without a new text; an additional container test with a fake upstream (override file).
- **Affects:**
  - Requirements: game-adapters → Reachability and limit: scenarios added (timeout); user-interface → Error translation: modified (text for no connection)
  - ADRs and earlier decisions: none
  - Tests: added (unit/integration with fakes); app/tests/helpers/ygo-fake.ts, tcgdex-fake.ts changed

## D-15: Outage tests assert that the app was not restarted

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-11)
- **Decision:** In each database outage case the chaos test also asserts that the app container was not restarted (`RestartCount` and `StartedAt` unchanged) and that it answers 503 during the outage instead of refusing the connection.
- **Rejected alternatives:** checking only that health recovers within 30 seconds.
- **Amendment (user decision 2026-12-18, after CI run #3 of PR #108):** for a database *restart* the test does not require a 503: a short restart can be bridged by a request that waits for its connection and then succeeds (run #3: no failed request in 2.7 s). Every failed answer during the restart must still be 503 `database_unavailable`. Stopped and paused keep the strict 503 check.
- **Affects:**
  - Requirements: none beyond D-06
  - ADRs and earlier decisions: none
  - Tests: container outage cases extended

## D-16: The hard kill goes through a short-lived helper container in the host PID namespace

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-13)
- **Decision:** Because a SIGKILL to PID 1 from inside the container is ignored (assumption, to be confirmed by the test), the chaos test sends `kill -9` to the host PID of the app process through a short-lived helper container started with `--pid=host`. No sudo is needed; the Docker group already has root-equivalent rights.
- **Rejected alternatives:** `sudo kill -9` on the host; `docker exec app kill -TERM 1` (a graceful end, not a crash).
- **Affects:**
  - Requirements: none beyond D-03
  - ADRs and earlier decisions: new ADR for the chaos test level records this
  - Tests: container crash case

## D-17: The chaos stack uses an own committed env file and never the real installation's settings

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-14)
- **Decision:** The chaos stack runs with a committed env file (`chaos/chaos.env`) passed through `--env-file` instead of `.env`: dummy secrets, own project name and `CONTAINER_PREFIX` `cardkeeper-chaos`, own image name `cardkeeper-chaos:local`, own port, no `COMPOSE_FILE`. At the end it is removed with `down -v`. Refines D-04.
- **Rejected alternatives:** only `-p` and `CONTAINER_PREFIX`; CI only, never on the Pi.
- **Implementation note (2026-12-18):** the file is named `chaos/chaos.env` instead of `chaos/.env.chaos`, because `.gitignore` excludes `.env.*` and tools treat `.env*` files as secrets; the behaviour is unchanged.
- **Affects:**
  - Requirements: development-release → Testing a branch next to the installation: kept and referenced
  - ADRs and earlier decisions: ADR 0022 kept; D-04 refined
  - Tests: container setup

## D-18: The sign-out rule is a pure helper

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-17)
- **Decision:** The rule "only a 401 signs out" becomes a pure function in `app/shared/utils`, used by `useAuth`, the auth-watch plugin and `useApiError`, and unit tested. No new dependency. Replaces the `useAuth` unit test named in D-02 and D-07.
- **Rejected alternatives:** adding `@nuxt/test-utils` (new dependency, ADR); manual check only.
- **Affects:**
  - Requirements: none beyond D-02, D-10
  - ADRs and earlier decisions: D-02, D-07 refined
  - Tests: added (unit)
- **Deviation (user decision 2026-12-18, verification finding V-3):** `useApiError` does not use `signsOut`; it keeps checking the code `unauthenticated`. A wrong password on the sign-in page also answers 401 (code `invalid_credentials`, app/server/services/users.ts:82), and signing out there would drop `?next`. `unauthenticated` is always a 401, so the rule "only a 401 ends the session" still holds.


## D-19: Chaos workflow on amd64 and arm64, 15 minutes per run

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-18)
- **Decision:** `chaos.yml` runs as a matrix on an amd64 and an arm64 runner, with a fixed timeout per test case and a limit of 15 minutes per run. Assumption to be checked during implementation: GitHub offers an arm64 runner (`ubuntu-24.04-arm`) for this repository; if not, the user is asked.
- **Rejected alternatives:** amd64 in CI and arm64 by hand on the Pi; amd64 only.
- **Affects:**
  - Requirements: development-release → Continuous integration: modified (D-04, matrix)
  - ADRs and earlier decisions: ADR 0016 kept (noted in the new ADR)
  - Tests: CI configuration

## D-20: `make chaos` runs on the developer host and in CI, not on the production host

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-20)
- **Decision:** `make chaos` is meant for the developer machine and the CI (which covers arm64 through D-19), not for the production Raspberry Pi. The exception "Node 24 on the host for `make chaos`" is named in README §Intro/§Development, docs/development.md and the Makefile comment. Operation still needs only Docker on the host.
- **Rejected alternatives:** `make chaos` also on the Pi (Node 24 on the production host, ADR 0001 extended).
- **Affects:**
  - Requirements: development-release → Development without a host installation: modified (D-12); operations → Self-hosted in containers: kept
  - ADRs and earlier decisions: ADR 0001 kept; D-17 refined (the chaos stack still never touches a real installation on a developer host)
  - Tests: none

## D-21: Health endpoint with its own 3 s query timeout; recovery measured by direct HTTP

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-23)
- **Decision:** `/api/health` uses its own query timeout of 3 seconds, below the 5 second timeout of the Docker probe, so a paused database gives 503 to Docker as well. "Works again within 30 seconds" (D-06) is measured by direct HTTP requests to `/api/health` of the chaos stack, counted from the moment the `db` container reports healthy.
- **Rejected alternatives:** 30 seconds for health too, documented that Docker sees a timeout instead of 503.
- **Affects:**
  - Requirements: operations → Health endpoint: modified (503, 3 s)
  - ADRs and earlier decisions: ADR 0003 extended (timeouts, noted in the new ADR); D-06, D-08 refined
  - Tests: container outage cases (measuring point)

## D-22: Pool wait timeout counts as 503, a wrong password at runtime stays 500; pool size set

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-24)
- **Decision:** A timeout while waiting for a free connection of the pool maps to 503 `database_unavailable`; a wrong password at runtime (`28P01`) stays 500 `internal_error` (a configuration error, visible in the log). The pool size is set explicitly (10, below `max_connections=30`).
- **Rejected alternatives:** both 503; both 500.
- **Affects:**
  - Requirements: operations → new requirement for the database outage
  - ADRs and earlier decisions: D-09 refined; ADR 0003 extended (pool size)
  - Tests: unit: classification of these two cases

## D-23: `chaos/` is checked in the required CI and updated by Dependabot

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-21)
- **Decision:** The required workflow tests.yml runs a type check of `chaos/`; Dependabot gets an entry for `/chaos` with the prefix `build:` and the Vitest group.
- **Rejected alternatives:** checking it only in the non-required `chaos.yml`; no checks.
- **Affects:**
  - Requirements: development-release → Continuous integration: modified; development-release → Dependency updates: modified
  - ADRs and earlier decisions: ADR 0018 kept (the type check is a step in an existing required job, no new required check)
  - Tests: CI configuration

## D-24: USERS: behaviour as today, wording clarified

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-22)
- **Decision:** The warning stays as today: it appears when the user table is empty. Compose refuses an unset or empty `USERS` before the start (`${USERS:?}`); the app rejects a `USERS` that is set but contains no valid name. An unset `USERS` outside Compose is not rejected by the app. Refines D-13.
- **Rejected alternatives:** a new warning for an unset `USERS`.
- **Affects:**
  - Requirements: operations → Check of the configuration at startup: modified (wording); users-access → Switch from a version without logins and operations → Configuration through environment variables: kept (the refusal happens at Compose level)
  - ADRs and earlier decisions: D-13 refined
  - Tests: app/tests/unit/config.test.ts case `USERS: ''` changed (D-13)

## D-25: New requirement: API errors carry no internal details

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-25); the rule itself is derived from app/server/lib/api-errors.ts:11 ("Unknown errors never leak their message.")
- **Decision:** A new requirement states that API errors carry a fixed message without driver, host or user details, with scenarios for `internal_error` and `database_unavailable`.
- **Rejected alternatives:** only a sentence in the new operations requirement.
- **Affects:**
  - Requirements: security (or user-interface) → new requirement: added
  - ADRs and earlier decisions: D-09 refined (it now has a requirement to point to)
  - Tests: unit: api-errors (message of an unknown and of a DB error)

## D-26: App start while the database is down: restart loop accepted and documented

- **Status:** accepted
- **Date:** 2026-12-17
- **Origin:** user decision (2026-12-17, answer to F-26)
- **Decision:** When the app (re)starts while the database is not reachable (e.g. after a reboot of the Pi), the migrations fail, the container ends and restarts in a loop until the database is back; meanwhile the browser shows the "no connection" text (D-14). This is accepted and documented as a scenario of the new operations requirement; there is no own container test.
- **Rejected alternatives:** a chaos case "app start with the DB down"; the entrypoint waits for the DB with a timeout.
- **Affects:**
  - Requirements: operations → new requirement for the database outage: scenario added
  - ADRs and earlier decisions: none
  - Tests: none (documented)

## Revised earlier decisions

| Earlier requirement or decision | Revised by | Reason | How it is documented |
|---|---|---|---|
| user-interface → Error translation | D-02 | new code `database_unavailable` with its own text | MODIFIED requirement in the delta spec |
| users-access → behaviour on a failed session check (every error = signed out, app/app/composables/useAuth.ts) | D-02 | only 401 signs out | MODIFIED requirement in the delta spec (exact requirement named in phase 3) |
| users-access → Pages lead to the sign-in without a login | D-10 | a 503 while asking for the session does not lead to the sign-in | MODIFIED requirement in the delta spec |
| user-interface → Error page | D-10 | DB text and a "try again" button | MODIFIED requirement in the delta spec |
| development-release → Development without a host installation | D-11 | Node on the host for `make chaos` | MODIFIED requirement in the delta spec |
| D-06 | D-08 | connect timeout alone does not end the hang on a paused DB | D-06 refined by D-08 |
| operations → Health endpoint | D-02 | answer while the DB is down becomes 503 | MODIFIED requirement in the delta spec |
| operations → Check of the configuration at startup | D-05 | `USERS` without a valid name and invalid URL variables are rejected; explicit startup step | MODIFIED requirement in the delta spec |
| development-release → Tests, Continuous integration, Development without a host installation | D-04 | chaos tests, `make chaos`, non-required workflow `chaos.yml` | MODIFIED requirements in the delta spec; new ADR for the chaos test level |
| ADR 0003 (PostgreSQL and Prisma) | D-06 | connection timeout of the database client | extended: noted in the context of the new ADR, ADR 0003 stays valid |
| D-04, D-11, D-05, D-02/D-07 | D-17, D-12, D-13, D-18 | refinements from round 4 | noted in the later decisions |
| D-06, D-08, D-09, D-13, D-17 | D-21, D-22, D-24, D-20 | refinements from round 6 | noted in the later decisions |
| development-release → Continuous integration, Dependency updates | D-23 | `chaos/` checked and updated | MODIFIED requirements in the delta spec |
