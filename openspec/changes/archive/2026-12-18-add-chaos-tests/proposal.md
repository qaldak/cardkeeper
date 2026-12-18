# Proposal: add-chaos-tests

## Why

The user wants chaos tests (instruction 2026-12-17): the database disappearing during operation with correctly shown errors, a hard container kill with an automatic restart, missing or broken environment variables, and failed calls to external services because of network loss. Today none of this is tested above unit level, and the challenge (`challenge.md`, F-01 to F-26) showed that several of these cases have no defined expected result: a database outage sends a signed-in user to the login page with a general message, a paused database makes requests hang, and the configuration check depends on the order of the Nitro plugins. The user decided to add the tests together with the fixes they need (D-01).

## What Changes

- **Database outage:** the API answers 503 `database_unavailable` with a fixed message when the database is not reachable (stopped, paused, restarted, pool exhausted); the database client gets a 5 s connect and a 30 s query timeout, the health endpoint its own 3 s timeout; the app recovers without its own restart (D-02, D-06, D-08, D-09, D-21, D-22).
- **Interface:** a 503 no longer signs the user out (only a 401 does); the overview alert and the error page show the text of the error code; the error page offers "try again" for a database outage; a new text for "no connection to the app" (D-02, D-10, D-14, D-18).
- **Configuration:** the check runs as an explicit startup step; `USERS` set without a valid name and invalid URL variables are rejected; documented exceptions (`SKIP_MIGRATIONS=1`, unset `USERS`) (D-05, D-13, D-24).
- **Restart:** documented and tested that a crash of the app process leads to an automatic restart, while `docker kill`, `docker stop` and `unhealthy` do not (D-03, D-16); an app start while the database is down loops until it is back (D-26).
- **Network loss:** offline and hang modes in the fakes of the card databases, the exchange-rate service and the image download; tests of the codes and timeouts (D-14).
- **Chaos test level:** new package `chaos/` (Vitest on the host, Node 24 + Docker), target `make chaos`, own env file and names (`cardkeeper-chaos`), new non-required workflow `chaos.yml` (PR opened/reopened/ready for review, label `chaos`, manual; amd64 + arm64; 15 min); type check of `chaos/` in the required CI and a Dependabot entry (D-04, D-11, D-12, D-17, D-19, D-20, D-23).
- **Error details:** a requirement that API errors carry no internal details (D-25).
- Not **BREAKING**: no change of the data, the API paths or the configuration of an existing installation; a `USERS` value without any valid name was already refused by Compose.

## Capabilities

### New Capabilities

- none: the behaviour belongs to existing capabilities (operations, user-interface, users-access, security, game-adapters, development-release).

### Modified Capabilities

- `operations`: Health endpoint and Check of the configuration at startup modified; added: behaviour on a database outage, timeouts of the database client, restart after a crash.
- `user-interface`: Error translation (new codes `database_unavailable`, no connection) and Error page ("try again", text of the code) modified.
- `users-access`: Pages lead to the sign-in without a login modified (only a missing or ended session leads to the sign-in, not an unavailable database).
- `security`: added: API errors carry no internal details.
- `game-adapters`: Reachability and limit modified (timeout of the card databases).
- `development-release`: Development without a host installation, Tests, Continuous integration and Dependency updates modified; added: chaos tests.

## Impact

- Code: `app/server/db.ts`, `app/server/lib/api-errors.ts` (+ a classifier of DB errors), `app/server/api/health.get.ts`, `app/server/lib/config.ts`, `app/server/plugins/*` (startup check), `app/shared/utils` (sign-out rule), `app/app/composables/useAuth.ts`, `useApiError.ts`, `app/app/plugins/auth-watch.client.ts`, `app/app/error.vue`, `app/app/pages/index.vue`, `app/i18n/locales/de.json`, `en.json`.
- Tests: `app/tests/unit/*` (api-errors, config, sign-out rule, adapters, rates, image download), `app/tests/integration/*` (DB unreachable), `app/tests/helpers/*-fake.ts`; new `chaos/`.
- Operations and tooling: `Makefile` (`chaos`), `.github/workflows/chaos.yml` (new), `.github/workflows/tests.yml` (type check of `chaos/`), `.github/dependabot.yml`, README, `docs/development.md`.
- ADRs: new ADR 0028 (chaos test level and database outage behaviour), extends ADR 0003; ADR 0001, 0016, 0018, 0022 kept.
- Release: `feat:` (minor).
