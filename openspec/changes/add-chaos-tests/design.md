# Design: add-chaos-tests

## Context

See `proposal.md` (Why) and the delta specs for the required behaviour. The decisions D-01 to D-26 are in `decisions.md`; this design names them by number and adds only how they are built. Facts about the current code that shape the approach:

- Every API handler goes through `handle()` (`app/server/utils/api.ts`), which maps errors with `toErrorResponse()` (`app/server/lib/api-errors.ts`); only `HttpError`, `ZodError` and P2002 are known today.
- The Prisma client is created with `new PrismaPg({ connectionString })` (`app/server/db.ts`) without any pool or timeout option.
- `useAuth.load()` turns every error into "signed out" (`app/app/composables/useAuth.ts`), while `auth-watch.client.ts` and `useAuth` (line 46) already compare `statusOf(error)` with 401.
- The configuration is read lazily in `useServices()`; the start aborts today only because the synchronous plugin `price-refresh.ts` calls it (F-05).
- The card database adapters already map a timeout or refused connection to 502 `upstream_unreachable` (`app/server/tcg/ygo/adapter.ts:46-54`, `tcgdex/adapter.ts`).

## Goals / Non-Goals

**Goals:**
- One place that decides "database not reachable" (D-09, D-22) and one place that decides "signed out" (D-18).
- Chaos tests that cannot touch a real installation (D-17) and finish within 15 minutes per architecture (D-19).

**Non-Goals:**
- No watchdog for `unhealthy` containers (D-03), no browser test tool (D-07), no container-level network cut (D-14), no DB connection in the startup check (D-13), no test of an app start with the database down (D-26).

## Decisions

1. **Classifier of database errors (D-09, D-22, D-25).** A new pure module `app/server/lib/db-errors.ts` exports `isDatabaseUnavailable(error)`. It walks `error`, `error.cause` (and Prisma's wrapped driver error) up to a fixed depth and matches a `code` of the lists in D-09, the pg messages "timeout exceeded when trying to connect", "Query read timeout" and "Connection terminated" (connect, pool-wait and query timeout of D-08/D-22). `28P01` is deliberately not in the list (D-22). `toErrorResponse()` checks it before the 500 fallback and returns 503 `database_unavailable` with the fixed message "Database not reachable". Alternative rejected in D-09: a probe query.
2. **Pool and timeouts (D-08, D-22).** `createPrisma(url, options?)` passes pool options to `PrismaPg`: `max: 10`, `connectionTimeoutMillis: 5000`, `query_timeout: 30000` (defaults, exported as constants; tests may pass shorter values). If the adapter does not pass them on, it gets an own `pg.Pool` with these options and an `error` listener on the pool, so that an idle connection that the database drops does not end the process (F-11). Which of the two applies is checked against Prisma 7.10.1 during implementation; the observable behaviour is the same.
3. **Health with 3 s (D-21).** `health.get.ts` races `SELECT 1` against a 3 s timer; on timeout it throws an error that the classifier counts as unavailable. Docker's probe (5 s) therefore always sees an answer.
4. **Startup check (D-05, D-13, D-24).** A new Nitro plugin `app/server/plugins/00.config.ts` (plugins run in file-name order) calls `checkConfigAtStartup()` (`app/server/lib/startup.ts`, a pure function around `loadConfig()` that logs and rethrows) synchronously; an error ends the start with the message. `loadConfig()` rejects a set `USERS` without a valid name and URL variables that `new URL()` cannot parse or that are not `http(s)`. The misleading comment in `users.ts` is corrected.
5. **Sign-out rule (D-02, D-10, D-18).** `app/shared/utils/session.ts` exports `signsOut(status)` (true only for 401) and `isNoAnswer(error)` (a fetch error without a status). `useAuth.load()`: 401 → `null`; any other error → rethrown as a Nuxt error with status and `data.code`, so the route middleware shows the error page instead of the sign-in. A call without any answer becomes a page error with status 503 and the code `no_connection` (derived from D-14, recorded after verification finding V-14: the app is unavailable for the browser, and the page needs a status). `auth-watch.client.ts` uses `signsOut`. `useApiError` keeps its check of the code `unauthenticated` (always a 401), because a 401 `invalid_credentials` of a wrong password must not sign out (D-18 deviation, V-3). The choice of the text key (`errorKey(error, exists)`: no answer → `errors.no_connection`, known code → `errors.<code>`, otherwise `errors.unknown`) moves into the same pure module, so `useApiError` and `error.vue` only translate and the rule is unit tested.
6. **Texts (D-02, D-10, D-14).** New keys `errors.database_unavailable`, `errors.no_connection` and `common.tryAgain` in `de.json` and `en.json`. `useApiError` returns `errors.no_connection` when `isNoAnswer(error)`. `error.vue` shows the text of `error.data.code` (fallback as today) and, for `database_unavailable`, a "try again" button that reloads the current URL. `pages/index.vue` shows `apiError(error)` instead of the fixed `errors.unknown`.
7. **Fault injection in the fakes (D-14).** The fakes are in-memory `fetch` stand-ins (`fetchFn`). `ygo-fake.ts` and `tcgdex-fake.ts` get a mode `offline` (`fetchFn` rejects like `fetch` does on a refused connection: a `TypeError` with a cause `ECONNREFUSED`) and `hang` (`fetchFn` settles only when the abort signal fires). Tests pass a short `timeoutMs` to keep them fast and assert the default timeouts (10 s, 5 s, 15 s) as constants. The rate and image tests use a stub fetch that never resolves until the abort signal fires.
8. **Integration test against a closed port (D-09).** Integration tests build a Prisma client for `postgresql://…@127.0.0.1:1/…` (closed port), for a local TCP server that accepts and never answers (with short timeouts passed to `createPrisma()`), and for `TEST_DATABASE_URL` with a wrong password (`28P01` → 500), and assert that the classifier sees the real error of the real driver, so a Prisma or pg update that changes the error shape fails the required CI.
9. **Chaos package (D-11, D-12, D-17, D-20).** `chaos/` holds `package.json` (vitest, typescript, @types/node), `tsconfig.json`, `vitest.config.ts` (no file parallelism, a timeout per test), `chaos.env` (dummy secrets, `CONTAINER_PREFIX=cardkeeper-chaos`, `APP_IMAGE=cardkeeper-chaos:local`, `APP_PORT=3999`, `USERS=chaos`, `PRICE_REFRESH_AFTER=off`), `compose.chaos.yml` (shorter healthcheck interval of `app`, so `unhealthy` appears within seconds; timeout stays 5 s) and helpers:
   - `docker.ts` runs `docker compose -p cardkeeper-chaos --env-file chaos/chaos.env -f docker-compose.yml -f chaos/compose.chaos.yml …` with a cleaned environment (only `PATH`, `HOME`, `USER`, `TMPDIR`, `XDG_RUNTIME_DIR`, `DOCKER_*`, `BUILDKIT_*`, `BUILDX_*`: what docker and its build need to find the daemon, rootless sockets and the builder), so neither `.env` nor shell variables such as `COMPOSE_FILE` or `APP_PORT` reach the stack; a guard refuses any project name other than `cardkeeper-chaos`.
   - `api.ts` signs in as `chaos` with the initial password and sets a new one through the API (F-15).
   - Global setup: `up -d --build --wait`; teardown: `down -v` and removal of the image `cardkeeper-chaos:local`.
10. **Chaos cases.** `db-outage.test.ts`: stopped (`docker compose stop db`), paused (`docker compose pause db`), restarted; each asserts 503 during the outage, 200 on `/api/health` within 30 s after `db` is healthy, and unchanged `RestartCount` and `StartedAt` of `app` (D-06, D-15, D-21); the paused case also asserts that `app` becomes `unhealthy` and is not restarted (D-03). `crash.test.ts`: `docker run --rm --pid=host --user root --entrypoint kill <app image> -9 <State.Pid>` (D-16; the app image is used as the helper, so no further image is pulled) → running again and healthy; `docker stop` and `docker kill` → stay exited (V-2). `config.test.ts`: `docker run` of the built image with a short `SESSION_SECRET`, `USERS=,` and a wrong `APP_DB_PASSWORD` → exits with the message in the log; `docker compose config` without `SESSION_SECRET` → refused.
11. **CI (D-04, D-19, D-23).** New `.github/workflows/chaos.yml`: `pull_request` types `opened`, `reopened`, `ready_for_review`, `labeled` (job condition: for `opened`, `reopened`, `ready_for_review` not a draft; for `labeled` only the label `chaos`, also on a draft, as an explicit request: user decision 2026-12-18, verification finding V-8; a label event of another label gets a concurrency group of its own and does not cancel a running chaos run, V-1), `workflow_dispatch`; matrix `ubuntu-latest` and `ubuntu-24.04-arm`; `timeout-minutes: 15`; Node 24; `make chaos`; on failure the logs of both containers. `tests.yml` gets a step "Type check chaos tests" in the existing required job; `dependabot.yml` an entry for `/chaos` with prefix `build:` and the Vitest group.
12. **Documentation.** README (§Intro exception, §Development `make chaos`, §Tests), `docs/development.md`, Makefile comment and target `chaos`; ADR 0028.

## Risks / Trade-offs

- [The error shapes of Prisma 7 / @prisma/adapter-pg are inferred] → decision 8 runs against the real driver in the required CI; the container cases confirm the three outage kinds.
- [The Docker restart behaviour (D-03, D-16) is assumed] → the chaos cases assert it; if Docker behaves differently, implementation stops and asks (harness rule).
- [Timing makes container tests flaky] → polling with deadlines instead of fixed sleeps, `--wait` on `up`, one retry of the whole run is not added (a flaky case is a finding).
- [arm64 runner not available for the repository] → checked during implementation; if not, the user is asked (D-19).
- [A 30 s query timeout cuts a query that is slower on the Pi] → the limit is a decision (D-08); the overview and the export are measured by hand on the Pi (manual check).
- [`make chaos` builds the image without a cache on a slow host] → accepted; CI uses its own runners.

## Migration Plan

No data migration. The release is a normal minor release; a running installation gets the new behaviour on its next start. Rollback: the previous image tag.

## Open Questions

- Whether `PrismaPg` passes the pool options on or an own `pg.Pool` is needed (decision 2): settled by reading the installed adapter; the behaviour stays the same.
