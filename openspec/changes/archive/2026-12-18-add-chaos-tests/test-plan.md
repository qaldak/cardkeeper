# Test plan: add-chaos-tests

Levels: `unit` and `integration` exist (`app/vitest.config.ts`, run by `make test` and the required CI); `chaos` is the new container level of this change (`chaos/`, run by `make chaos` and `chaos.yml`, D-04, D-11, D-12); there is no browser level (D-07), so visible texts are `manual`.

## Scenarios

| Spec → requirement → scenario | Level | Test file | Cases | Decisions | Status |
|---|---|---|---|---|---|
| operations → Health endpoint → Database off | integration; chaos | app/tests/integration/database-outage.test.ts; chaos/tests/stack/db-outage.test.ts | health handler against a closed port → 503 `database_unavailable`; in the stack with `db` stopped → 503, not a refused connection | D-02, D-21 | passing |
| operations → Health endpoint → Database paused | chaos | chaos/tests/stack/db-outage.test.ts | `db` paused → 503 within 5 s (3 s limit); edge: Docker status turns `unhealthy`, container not restarted | D-03, D-21 | passing |
| operations → Check of the configuration at startup → Too short | unit; chaos | app/tests/unit/config.test.ts (existing case); chaos/tests/stack/config.test.ts | `loadConfig` throws; image started with a 9-character secret (`too-short`) exits, the log names `SESSION_SECRET` | D-05 | passing |
| operations → Check of the configuration at startup → Users without a valid name | unit; chaos | app/tests/unit/config.test.ts; chaos/tests/stack/config.test.ts | `USERS=,`, `USERS=''`, `USERS=' , '` rejected with `USERS` in the message; image with `USERS=,` exits; negative: `USERS='anna,,max'` still `['anna','max']` | D-05, D-13, D-24 | passing |
| operations → Check of the configuration at startup → Invalid URL | unit | app/tests/unit/config.test.ts | `not a url`, `ftp://x` rejected for each of `YGOPRODECK_API_URL`, `TCGDEX_API_URL`, `EXCHANGE_RATE_API_URL`, message names the variable; edge: `example.com/api` and `http://` without a host also rejected; `http://localhost:8080/api/` accepted; unset or blank → default | D-05, D-13 | passing |
| operations → Check of the configuration at startup → Unset users outside Compose | unit | app/tests/unit/config.test.ts ("uses documented defaults", unchanged) | unset `USERS` → `users: []`, no throw | D-13, D-24 | passing |
| operations → Check of the configuration at startup → Wrong database password | chaos | chaos/tests/stack/config.test.ts | image with a wrong `DATABASE_URL` password → exits, log contains the migration error; with `SKIP_MIGRATIONS=1` → runs without a restart, `/api/health` (asked through `docker exec`, the container publishes no port) answers 500 | D-05, D-13, D-22 | passing |
| (D-05, no spec scenario) startup step independent of plugin order | unit | app/tests/unit/config-plugin.test.ts | the plugin `00.config.ts` throws synchronously on a bad value (no rejected promise); it is the first plugin by file name | D-05 | passing |
| operations → Behaviour on a database outage → Database stopped | chaos | chaos/tests/stack/db-outage.test.ts | `docker compose stop db` → `/api/cards` 503 `database_unavailable`; body has the fixed message only | D-02, D-06, D-09 | passing |
| operations → Behaviour on a database outage → Database paused | chaos | chaos/tests/stack/db-outage.test.ts | `docker compose pause db` → `/api/cards` 503 after at most 30 s (client timeout of the test 45 s) | D-06, D-08 | passing |
| operations → Behaviour on a database outage → Database back | chaos | chaos/tests/stack/db-outage.test.ts | for stopped, paused, restarted (restarted: every failed answer during `docker compose restart db` is 503 `database_unavailable`, verification V-4; none required, D-15 amendment 2026-12-18): after `db` is healthy, `/api/health` 200 within 30 s; `RestartCount` and `StartedAt` of `app` unchanged; the session cookie of before still works | D-06, D-15, D-21 | passing (assertion during the restart added after verification V-4) |
| operations → Behaviour on a database outage → Wrong password at runtime | integration | app/tests/integration/database-outage.test.ts | client for `TEST_DATABASE_URL` with a wrong password → error maps to 500 `internal_error`, not 503; classifier unit case for `28P01` | D-22 | passing |
| operations → Behaviour on a database outage → App start while the database is down | manual | — | see manual checks (no automated test by D-26) | D-26 | passing (manual, 2026-12-18) |
| operations → Timeouts of the database client → Long query | integration; manual | app/tests/integration/database-outage.test.ts | client with a query timeout of 1 s: `pg_sleep(0.2)` succeeds, `pg_sleep(3)` fails and maps to 503; integration (same file): defaults 5000 / 30000 / 10 exported; manual: large export on the Pi | D-08, D-22 | passing; manual part open |
| operations → Timeouts of the database client → No answer | integration | app/tests/integration/database-outage.test.ts | local TCP server that accepts and never answers, connect timeout 0.5 s → 503 within 5 s; pool of size 1 busy → pool-wait timeout → 503 | D-08, D-09, D-22 | passing |
| operations → Restart after a crash → Crash | chaos | chaos/tests/stack/crash.test.ts | `kill -9` of the host PID through `docker run --rm --pid=host` → container running again, `RestartCount` +1, `/api/health` 200 | D-03, D-16 | passing |
| operations → Restart after a crash → Manual stop | chaos | chaos/tests/stack/crash.test.ts | `docker stop` and `docker kill` → still exited after 15 s; afterwards `up -d` for the next case | D-03 | passing (`docker stop` added after verification V-2) |
| operations → Restart after a crash → Unhealthy | chaos | chaos/tests/stack/db-outage.test.ts (paused case) | status `unhealthy` reached, `RestartCount` unchanged | D-03 | passing |
| user-interface → Error translation → Unknown code | unit | app/tests/unit/session-rule.test.ts | `errorKey` with an unknown code → `errors.unknown`; without code → `errors.unknown` | D-18 | passing |
| user-interface → Error translation → Database not reachable | unit; manual | app/tests/unit/session-rule.test.ts; app/tests/unit/locales.test.ts | `errorKey` 503 + `database_unavailable` → `errors.database_unavailable`; key present in de and en; manual: overview alert text | D-02, D-07 | passing; manual passing (2026-12-18) |
| user-interface → Error translation → No connection to the app | unit; manual | app/tests/unit/session-rule.test.ts; app/tests/unit/locales.test.ts | fetch error without status → `errors.no_connection`; with status 500 → not; key in de and en; manual: save while offline | D-14, D-07 | passing; manual passing (2026-12-18) |
| user-interface → Error page → Error | manual | — | unknown page → "404" and the back button (unchanged behaviour) | D-10 | passing (manual, 2026-12-18) |
| user-interface → Error page → Reload during a database outage | chaos; manual | chaos/tests/stack/db-outage.test.ts | signed-in GET `/cards/<id>` (HTML) while `db` is stopped → status 503, the HTML contains the `database_unavailable` text of the page language and no redirect to `/login`; manual: button "try again" visible, de/en, mobile | D-10, D-07 | passing; manual passing on desktop, mobile Safari left open by the user (2026-12-18) |
| user-interface → Error page → Trying again after the outage | chaos; manual | chaos/tests/stack/db-outage.test.ts | after `db` is back the same GET with the same cookie → 200; manual: press the button | D-10 | passing; manual passing (2026-12-18) |
| users-access → Pages lead to the sign-in without a login → Page without login | unit; chaos | app/tests/unit/session-rule.test.ts; chaos/tests/stack/db-outage.test.ts (setup) | `signsOut(401)` true; GET `/cards/5` without cookie → redirect to `/login?next=/cards/5` | D-18 | passing |
| users-access → Pages lead to the sign-in without a login → Database not reachable | unit; chaos | app/tests/unit/session-rule.test.ts; chaos/tests/stack/db-outage.test.ts | `signsOut(503)` false; signed-in GET of a page while `db` is stopped → no redirect to `/login` (covered with the reload case) | D-02, D-10, D-18 | passing; client-side navigation checked by hand (2026-12-18, verification V-11) |
| users-access → Pages lead to the sign-in without a login → No answer | unit; manual | app/tests/unit/session-rule.test.ts | `signsOut(undefined)` false, `isNoAnswer` true for a fetch error without response; manual: tab hidden, app stopped, tab visible → still signed in | D-14, D-18 | passing; manual passing (2026-12-18) |
| security → API errors carry no internal details → Unexpected error | unit | app/tests/unit/api-errors.test.ts | `new Error('relation cards does not exist')` → 500 `internal_error`, message fixed | D-25 | passing |
| security → API errors carry no internal details → Database outage | unit; integration | app/tests/unit/api-errors.test.ts; app/tests/integration/database-outage.test.ts | error whose message names host `db` and role `cardkeeper` → 503 body without both; real driver error of the closed port → same | D-09, D-25 | passing |
| game-adapters → Reachability and limit → Limit | unit | app/tests/unit/ygo-adapter.test.ts, tcgdex-adapter.test.ts (existing) | unchanged | — | passing |
| game-adapters → Reachability and limit → Network down | unit; integration | app/tests/unit/ygo-adapter.test.ts, tcgdex-adapter.test.ts (existing); app/tests/integration/api-calls.test.ts | fake in mode `offline` → 502 `upstream_unreachable` through the service; both games | D-14 | passing |
| game-adapters → Reachability and limit → No answer | unit | app/tests/unit/ygo-adapter.test.ts, tcgdex-adapter.test.ts | fake in mode `hang`, the timeout shortened with `shortTimeouts()` → 502 `upstream_unreachable`; the requested timeout is 10 000 ms | D-14 | passing |
| (D-14, no spec scenario) exchange-rate service without answer | unit | app/tests/unit/rates.test.ts | stub that settles only on abort → behaviour of the existing failure case; default timeout 5 000 ms | D-14 | passing |
| (D-14, no spec scenario) image download without answer | unit | app/tests/unit/image-download.test.ts | stub that settles only on abort → the existing failure result; default timeout 15 000 ms | D-14 | passing |
| development-release → Development without a host installation → Dev | manual | — | `make dev` still starts with only Docker (unchanged) | — | manual, open |
| development-release → Development without a host installation → Chaos tests | manual | — | `make chaos` on a host with Node 24 and Docker installs only `chaos/` packages (no `app/node_modules` on the host) | D-11, D-12, D-20 | partly (manual, 2026-12-18, see manual checks) |
| development-release → Tests → Test database | integration (existing) | app/tests/integration/* | unchanged | — | passing |
| development-release → Tests → Card database offline | integration | app/tests/integration/api-calls.test.ts | see "Network down" | D-14 | passing |
| development-release → Tests → Database closed | integration | app/tests/integration/database-outage.test.ts | see "Database off" | D-09 | passing |
| development-release → Continuous integration → Type error | CI (existing) | .github/workflows/tests.yml | unchanged | — | passing |
| development-release → Continuous integration → Type error in the chaos tests | manual | .github/workflows/tests.yml | a deliberate type error in `chaos/` fails the new step locally (`npx tsc --noEmit` in `chaos/`), then removed | D-23 | passing (manual, 2026-12-18) |
| development-release → Dependency updates → Dev update | CI (existing) | — | unchanged | — | passing |
| development-release → Dependency updates → Chaos package | manual | .github/dependabot.yml | entry for `/chaos` with prefix `build:` and the Vitest group (review of the file) | D-23 | passing (manual review, 2026-12-18) |
| development-release → Chaos tests → Pull request opened | manual | .github/workflows/chaos.yml | on the pull request of this change: workflow runs on amd64 and arm64 | D-04, D-19 | passing (manual, PR #108, 2026-12-18): run #1 on opening, amd64 and arm64 green |
| development-release → Chaos tests → Later commit | manual | .github/workflows/chaos.yml | a further commit on the pull request: no new chaos run | D-04 | passing (manual, PR #108, 2026-12-18): the push of commit fcc71bf started "Tests" but no chaos run |
| development-release → Chaos tests → Label | manual | .github/workflows/chaos.yml | label `chaos` added → run; another label → no run, and a running chaos run is not cancelled (verification V-1) | D-04 | passing (manual, PR #108, 2026-12-18): `chaos` starts a run; `enhancement` added during it starts a skipped run and does not cancel the running one |
| development-release → Chaos tests → Failure does not block | manual | — | the chaos check is not listed as required in the pull request (ADR 0018 unchanged) | D-04 | passing (2026-12-18, checked by the user through the GitHub API: no required status checks at all, neither in the ruleset "Protect main" nor in branch protection) |
| development-release → Chaos tests → Installation next to it | unit; manual | chaos/tests/unit/guard.test.ts | guard refuses any project name other than `cardkeeper-chaos`; the cleaned environment drops `COMPOSE_FILE`, `APP_PORT`, `APP_IMAGE` of the shell; manual: containers, volumes and image tags of a running `cardkeeper` stack unchanged after `make chaos` | D-17 | passing; manual partly (2026-12-18, see manual checks) |

## Existing tests that change

| Test | Change | Reason |
|---|---|---|
| app/tests/unit/config.test.ts → "reads the users, ignoring blanks and names that appear twice" (line 62: `USERS: ''` → `[]`) | adapt: `USERS: ''` now throws | D-13, D-24 (a set `USERS` without a valid name is rejected) |
| app/tests/unit/api-errors.test.ts → "hides the message of unexpected errors" | extend (case with a DB-like text stays 500) | D-25 |
| app/tests/helpers/ygo-fake.ts, tcgdex-fake.ts | extend: modes `offline`, `hang` | D-14 |

No existing test is removed.

## Commands

```sh
make lint
make typecheck
make test
make chaos
(cd chaos && npx tsc --noEmit)
docker compose -p cardkeeper-chaos --env-file chaos/chaos.env -f docker-compose.yml -f chaos/compose.chaos.yml config --quiet
openspec validate add-chaos-tests --strict
openspec validate --specs --strict
```

## Manual checks

| Check | Steps | Expected | Done |
|---|---|---|---|
| DB text in the overview (de, en) | `make dev`, sign in, open the overview, `docker compose stop db`, change a filter; switch the language and repeat | the `database_unavailable` text in German and English, the user stays on the page | yes, 2026-12-18 by the user on the chaos stack (desktop) |
| Error page on reload (desktop, mobile Safari) | with `db` stopped reload a card page on desktop and an iPhone; press "try again" after `docker compose start db` | error page with the DB text and "try again"; after the start the card page loads without a login | desktop yes, 2026-12-18 by the user on the chaos stack; mobile Safari left open by the user (stack only reachable locally) |
| No connection | stop the app container while a card page is open, save a change; make the tab hidden and visible again | the "no connection" text; still signed in | yes, 2026-12-18 by the user on the chaos stack |
| Navigation during a database outage (V-11) | signed in on the chaos stack, overview open, `stop db`, click a card without reloading | error page 503 with the DB text and "try again", no sign-in page | yes, 2026-12-18 by the user: 503, "Die Datenbank ist im Moment nicht erreichbar. Bitte versuche es in einer Minute erneut.", button "Erneut versuchen" |
| Unknown page | open `/does-not-exist` | "404" and the back button as before | yes, 2026-12-18 by the user on the chaos stack: 404, "Die Karte wurde nicht gefunden.", back button, no "try again" |
| App start while the DB is down | `docker compose stop db`, `docker compose restart app`, watch `docker compose ps` and the logs; `docker compose start db` | app restarts in a loop with the migration error; after the DB is back the app runs and `/api/health` answers 200 | yes, 2026-12-18 on the chaos stack (production image): `Up 1 second (health: starting)` in a loop, log `P1001: Can't reach database server at db:5432` per attempt; after `start db` both containers `healthy` without intervention |
| Long export on the Pi | on the Pi with the real collection: CSV export and the overview without filter | both finish (below the 30 s query timeout) | open: after the release on the Pi (user, 2026-12-18) |
| `make chaos` next to a running installation | on the developer host with a running `cardkeeper` stack: `docker ps -a`, `docker volume ls`, `docker images` before and after `make chaos` | nothing of `cardkeeper` changed; nothing of `cardkeeper-chaos` left | partly, 2026-12-18: after two runs no container, volume or image of `cardkeeper-chaos` left; `cardkeeper_app`/`cardkeeper_db` (created 2026-11-07) unchanged, but they were stopped, not running |
| `make chaos` installs only `chaos/` | run on a clean checkout | only `chaos/node_modules` is created | partly, 2026-12-18: the run installed 40 packages with `npm --prefix chaos ci`, the target calls npm only with `--prefix chaos`; not repeated on a clean checkout |
| Type error in `chaos/` | add `const x: number = 'a'` to a chaos file, run the type check, remove it | the check fails, then passes | yes, 2026-12-18: TS2322, exit 2; after removal exit 0 |
| Dependabot entry | read `.github/dependabot.yml` | `/chaos` with `build:` and the Vitest group | yes, 2026-12-18: `/chaos`, prefix `build: npm-chaos`, group `vitest` |
| Chaos workflow triggers | on the pull request of this change: opened, a later commit, label `chaos`, another label | runs on open (amd64 + arm64), not on the commit, runs on `chaos`, not on another label; not required | yes, 2026-12-18 on PR #108: run on open (both green), none on the later commit, run on `chaos`, skipped run on `enhancement` without cancelling the running one; no required check |

## Runs

- 2026-12-18, `make test` equivalent with an own project (`CONTAINER_PREFIX=cardkeeper-dev`, `-p cardkeeper-dev`, plus `npx nuxt prepare`, see challenge.md F-27): lint and type check pass; 697 of 699 tests pass, the 2 failures were faults of `database-outage.test.ts` (`pg_sleep` returns `void`; a Prisma query only runs once awaited); after the fix the file passes, 9 of 9.
- 2026-12-18, `make chaos` on the developer host (Node 22.23 instead of 24, engine warning only): 4 files, 14 tests pass in 186 s; afterwards no container, volume or image of `cardkeeper-chaos` left.
- 2026-12-18, second `make chaos` run, started while the manually started chaos stack was up (the setup replaced it): 4 files, 14 tests pass in 139 s.
- 2026-12-18, third `make chaos` run after the verification fixes (V-2 `docker stop`, V-4 503 during the restart): 4 files, 15 tests pass in 159 s.
- 2026-12-18, workflow `chaos.yml` on PR #108: run #1 (opened) amd64 and arm64 green; run #3 (label `chaos`) one job failed in `db-outage.test.ts` → restarted: `expected [] to include '503 database_unavailable'` (no request failed during the 2.7 s restart, all answered 200); run #5 (label `chaos`) both green; runs #2 and #4 (label `enhancement`) skipped as intended.
- Not observed: the tests failing before the code existed (the implementation was in place before the first run against Docker and PostgreSQL).

## Exit criteria

- Every scenario row is `passing`.
- Every command above passes.
- Every manual check is done, or left open by the user (named here).

Confirmed as complete by the user on 2026-12-18.
