# Challenge: add-chaos-tests

## Requirement

Given by the user on 2026-12-17, verbatim:

> Chaostests implementieren: Ich will das die App Chaostests enthält wie z.b. dass die DB im Betrieb wegfällt und entsprechende Fehler korrekt angezeigt werfden. Oder harter Container-Kill und prüfen, ob automatisch ein Restart erfolgt. Fehlende oder kaputte env variablen ausprobieren. Fehlende API-Aufrufe z.B. aufgrund Netzwerkverlust korrekt reagieren etc.

## Context read

- Specs: operations (Self-hosted in containers, Configuration through environment variables, Check of the configuration at startup, Health endpoint, Hardening and resources), user-interface (Error translation, Error page), game-adapters (Errors of the card database, Reachability and limit), development-release (Tests, Continuous integration, Development without a host installation, Branch names), prices, images, currency-conversion, users-access
- ADRs and earlier decisions: ADR 0001, 0003, 0007, 0016, 0018, 0022; no archived change touches this area
- Code and tests: docker-compose.yml, docker-compose.dev.yml, app/Dockerfile, app/docker-entrypoint.sh, Makefile, .github/workflows/tests.yml, app/server/api/health.get.ts, app/server/utils/{services,api,auth}.ts, app/server/lib/{config,api-errors,public-paths,image-download}.ts, app/server/plugins/*.ts, app/server/services/{rates,prices}.ts, app/server/tcg/{ygo,tcgdex}/adapter.ts, app/app/composables/{useApiError,useAuth}.ts, app/app/middleware/auth.global.ts, app/app/plugins/auth-watch.client.ts, app/app/error.vue, app/i18n/locales/*.json, app/vitest.config.ts, app/tests/unit/{config,ygo-adapter,tcgdex-adapter,rates,locales}.test.ts, app/tests/helpers/*-fake.ts

## Findings

| ID | Type | Severity | Finding | Source | Status |
|---|---|---|---|---|---|
| F-01 | ambiguity | blocking | Scope: only tests of today's behaviour (`test:`, no release), or also fix the gaps the tests show (`feat:`/`fix:`, MODIFIED requirements)? | CLAUDE.md "Keep spec and code in step"; development-release → Branch names with the type spelled out ("the type is the one of the change") | resolved → D-01 |
| F-02 | gap | blocking | No requirement says what a user sees when the DB goes away. Every API call reads the user from the DB, so `/api/auth/me` answers 500 `internal_error`; `useAuth.load` treats every error as signed out and the middleware sends the user to `/login`, where the login fails with `errors.unknown`. This contradicts the rule in auth-watch ("a failed network call changes nothing"). No de/en text for "database not reachable". | app/server/utils/auth.ts:22; app/app/composables/useAuth.ts:23-25; app/app/middleware/auth.global.ts:7; app/app/plugins/auth-watch.client.ts:3; app/server/lib/api-errors.ts:24; user-interface → Error translation | resolved → D-02 |
| F-03 | ambiguity | blocking | "Hard kill → automatic restart" depends on the kind of kill. Inferred from Docker behaviour (not verifiable in the repo): `docker kill`/`stop` count as a manual stop and `unless-stopped` does not restart; a crash/OOM/host-side `kill -9` of the process does; Docker never restarts an `unhealthy` container, so the app HEALTHCHECK only sets a status. Restart on unhealthy needs an extra component (ADR). | docker-compose.yml:41 `restart: unless-stopped`; app/Dockerfile HEALTHCHECK; app/docker-entrypoint.sh `exec "$@"` | resolved → D-03 |
| F-04 | risk | non-blocking | DB outage recovery and hangs are unspecified: no connect/query timeout on the `pg` pool (inferred: a paused DB may hang requests); each healthcheck during an outage logs a 500 stack; a running price tranche is only marked `interrupted` after one hour. | app/server/db.ts:7; app/server/utils/api.ts:21-22; app/server/services/prices.ts:138-141; operations → Health endpoint | resolved → D-06 |
| F-05 | ambiguity | blocking | Bad env is caught at three layers with different results: Compose `${…:?}` refuses missing mandatory values; the app throws on invalid values (inferred: the abort really comes from the synchronous price-refresh plugin, the async users plugin only rejects); not caught: `USERS=,`, URL variables. Wrong DB credentials make the migrations fail under `set -eu` → exit → with `unless-stopped` an endless restart loop (inferred). What counts as "correct" is not defined. | docker-compose.yml:17,20,56,58; app/server/plugins/users.ts:1-4; app/server/plugins/price-refresh.ts:8; app/docker-entrypoint.sh:3,22-25; operations → Check of the configuration at startup | resolved → D-05 |
| F-06 | option | non-blocking | Network loss to the card databases is covered by unit tests with a failing fetch (`upstream_unreachable`); the timeouts (YGO/TCGdex 10s, rates 5s, image 15s) and a hanging server are not tested; the fakes have no offline/hang mode. Loss of the browser's connection to the app shows `errors.unknown`; no "no connection" text. | app/tests/unit/ygo-adapter.test.ts; tcgdex-adapter.test.ts; rates.test.ts; app/server/tcg/ygo/adapter.ts:49; tcgdex/adapter.ts:49; rates.ts:35; image-download.ts:21; useApiError.ts:13 | resolved → D-14 (sharpened by F-19) |
| F-07 | gap | blocking | Where container-level chaos tests run is undefined: the `test` service has no Docker access (a socket mount would make tests root on the host); a new CI job is not a required check (ADR 0018), extending the required `docker` job slows every PR and release; on the Pi the default prefix would hit the real `cardkeeper_db` (ADR 0022); CI only covers amd64 (ADR 0016). | docker-compose.dev.yml (test service); .github/workflows/tests.yml (docker job); ADR 0018; ADR 0022; ADR 0016 | resolved → D-04 |
| F-08 | test | non-blocking | "Errors shown correctly" cannot be checked in a browser: no component/browser test runner exists; a new one (e.g. Playwright) is a new dependency (ADR). Without it: API status + `data.code` + translation key in both locales, visible text as manual check. | app/vitest.config.ts (unit, integration, `environment: 'node'`); app/package.json; app/tests/unit/locales.test.ts | resolved → D-07 |
| F-09 | risk | blocking | D-06 "connection timeout" does not end the hang on a paused DB: inferred from node-postgres/Docker, a query on a pooled connection to a frozen server hangs without limit; a connect timeout only covers new connections, so a query timeout is needed too, and its value must not cut legitimate long queries (overview in memory, CSV export on the Pi). Hung health checks hold pool connections. | decisions.md D-06; app/server/db.ts:7; app/Dockerfile HEALTHCHECK `--timeout=5s`; ADR 0013, ADR 0014 | resolved → D-08 |
| F-10 | ambiguity | blocking | How the server recognises `database_unavailable` is undefined: only P2002 is mapped today; inferred error shapes differ per case (stopped: DNS `EAI_AGAIN`/`ENOTFOUND`; paused: pg timeout errors; restarted: `57P01`/"Connection terminated"; maybe P1001/P1017). Open whether `53300`, pool wait timeout, `28P01` count as 503. The 503 must carry a fixed message (driver messages contain host and user). | app/server/lib/api-errors.ts:12-29 | resolved → D-09 |
| F-11 | test | non-blocking | An app crash during the outage (inferred: unhandled pool `error` event) would let D-06 pass falsely: Docker restarts the app, migrations fail while the DB is down, the port refuses instead of 503, and after the DB returns health is fine. Only `RestartCount`/`StartedAt` unchanged proves "without a restart of its own". | docker-compose.yml:41; app/docker-entrypoint.sh:3,21-26; decisions.md D-06 | resolved → D-15 |
| F-12 | gap | blocking | D-02 covers an already loaded page only. Reload/first open (SSR): `useAuth` does not know the user yet, so a 503 leads to `/login` (null) or the error page (throw). The overview shows a hard-coded `errors.unknown` alert; the card page throws a fatal 503 and `error.vue` shows `errors.unknown`, its back button leads to `/` which hits the dead DB again. The login page itself works (no DB call without cookie, login POST uses `useApiError`). | app/app/composables/useAuth.ts:20-25; app/app/middleware/auth.global.ts:6-7; app/app/error.vue:16; app/app/pages/index.vue:372; app/app/pages/cards/[id].vue:24-25; app/app/pages/login.vue:29; user-interface → Error page; users-access → Pages lead to the sign-in without a login | resolved → D-10 |
| F-13 | gap | non-blocking | `kill -9` from inside does not work: node is PID 1 (`exec`, no `init`), PID 1 ignores SIGKILL from its own namespace (inferred); a host-side kill needs the host PID and sudo, not reachable on Docker Desktop/rootless. Option: helper container with `--pid=host`. | app/docker-entrypoint.sh:26; app/Dockerfile (no init); docker-compose.yml (no `init:`); decisions.md D-03 | resolved → D-16 |
| F-14 | risk | non-blocking | `make chaos` on the Pi can touch the real installation: Compose reads the real `.env` unless `--env-file` replaces it (real `APP_PORT` collides, `COMPOSE_FILE` adds Watchtower/Diun labels); inferred: `up --build` tags the branch build with the real `image:` name (`ghcr.io/qaldak/cardkeeper:latest` or `APP_IMAGE`), so the next `docker compose up -d` of the real stack could run the branch build against real data. | docker-compose.yml:37-38,65; .env.example:41-47; docs/development.md:10-11; decisions.md D-04 | resolved → D-17 |
| F-15 | gap | blocking | Runner and language of the container chaos tests are undecided: Vitest on the host needs Node (breaks "only Docker on the host"), in the `test` service it needs the Docker socket (rejected); a shell script needs `docker exec <app> wget`/`node -e` for JSON. Login: a new `USERS` name has the initial password and must change it via the API before card endpoints work. | development-release → Development without a host installation; .github/workflows/tests.yml:100; users-access → The first login forces an own password | resolved → D-11, D-12 |
| F-16 | gap | non-blocking | D-05 limits: invalid URL variables cannot reach the app through `.env` in the production stack (not passed on); wrong DB credentials end the container only because the migrations fail (with `SKIP_MIGRATIONS=1` the app starts); unset `USERS` (possible outside Compose) not decided; config.test.ts "uses documented defaults" (`users: []`) and line 62 break. | operations → Further variables of the app; app/docker-entrypoint.sh:21; app/tests/unit/config.test.ts:10-22,62; users-access → Users come from the configuration | resolved → D-13 |
| F-17 | test | non-blocking | The planned `useAuth` unit test (D-02/D-07) cannot run: no test imports from `app/app/`, `useAuth` needs Nuxt auto-imports (useState, useRequestFetch, useCookie), no `@nuxt/test-utils`. Option: move "only 401 signs out" into a pure helper in `shared/utils`. | app/vitest.config.ts; app/app/composables/useAuth.ts:5-14; app/package.json | resolved → D-18 |
| F-18 | risk | non-blocking | CI chaos covers amd64 only; arm64 (Pi, ADR 0016) only via `make chaos` on the Pi, with a full Nuxt build and a second PostgreSQL next to the live stack. No time budget or per-case timeout decided. Inferred: GitHub offers arm64 runners for public repositories. | docs/adr/0016; .github/workflows/tests.yml `runs-on: ubuntu-latest`; operations → Hardening and resources | resolved → D-19 |
| F-19 | option | non-blocking | Sharpens F-06: cutting the app container's network also cuts the DB, so a container test cannot separate "card database unreachable" from D-02; pointing the URLs at a fake needs an override file. In the browser a failed fetch has no status and shows `errors.unknown`, no "no connection" text. Option: unit level with hang/offline modes in the fakes plus a de/en text. | docker-compose.yml (one network); app/app/composables/useAuth.ts:5-6; app/app/composables/useApiError.ts:13 | resolved → D-14 |
| F-20 | gap | non-blocking | "Only Docker on the host" is also stated outside the requirement D-11/D-12 revise; with D-17 `make chaos` may run on the Pi, i.e. Node 24 on the production host (inferred). | README.md:9, :176; docs/development.md:3; Makefile:1; docker-compose.dev.yml:6; docs/adr/0001-hosting-self-hosted.md:14; operations → Self-hosted in containers | resolved → D-20 |
| F-21 | gap | non-blocking | The new package `chaos/` is not covered by `make lint`/`typecheck`, the required CI (working directory `app`) or Dependabot (`/app`, `/`); `chaos.yml` is not required, so errors or outdated Vitest in `chaos/` can reach `main` unnoticed. | docker-compose.dev.yml:46,48; .github/workflows/tests.yml:17; .github/dependabot.yml; development-release → Dependency updates, Continuous integration | resolved → D-23 |
| F-22 | ambiguity | non-blocking | D-13 "unset USERS stays a warning as today": two requirements say the start is refused without `USERS` (true only at Compose level), and today's warning appears only when the user table is empty, not when `USERS` is unset. | users-access → Switch from a version without logins (spec line 249); operations → Configuration through environment variables; app/server/plugins/users.ts:10-11 | resolved → D-24 |
| F-23 | ambiguity | non-blocking | With D-08 `/api/health` on a paused DB answers 503 only after up to 30 s, but the Docker probe gives up after 5 s and each probe holds a pool connection (inferred); "works again within 30 s" (D-06) has no fixed measuring point (direct HTTP or Docker status, from DB start or from DB healthy). | app/Dockerfile:89; app/server/api/health.get.ts:3; decisions.md D-06, D-08, D-15 | resolved → D-21 |
| F-24 | ambiguity | non-blocking | D-09 leaves open whether a pool-wait timeout (inferred: same error as the connect timeout) and `28P01` (wrong password at runtime) are 503 or 500; pool size not set (pg default 10, `max_connections=30`). A busy but healthy DB on the Pi could show "not reachable". | challenge.md F-10; decisions.md D-09; app/server/db.ts:7 | resolved → D-22 |
| F-25 | gap | non-blocking | D-09 refers to a security requirement on not leaking details that does not exist in any spec; the rule is only a code comment. | openspec/specs/security/spec.md (no such requirement); app/server/lib/api-errors.ts:11 | resolved → D-25 |
| F-26 | gap | non-blocking | The app (re)starting while the DB is down is not covered: migrations fail, the container exits and loops, the port refuses (browser shows the D-14 text, not the D-02 text); inferred: after a reboot the restart policy ignores `depends_on`, and the restart back-off can push recovery past 30 s. | app/docker-entrypoint.sh:3,21-23; docker-compose.yml:42-44; decisions.md D-03, D-06, D-15 | resolved → D-26 |
| F-27 | risk | non-blocking | `make test` and `make dev` run as Compose project `cardkeeper` with the default prefix, the same as production, so they can take over its containers; found when `make test` failed on an existing `cardkeeper_db` (2026-12-18). Out of scope of this change. | docker-compose.yml:5,12,40; Makefile:3,23; docker-compose.dev.yml | resolved → separate change |

## Questions and answers

### Round 1 (2026-12-17)

- **Q (F-01):** Only test today's behaviour, or also fix the gaps the tests show in this change? Options: tests plus the small fixes decided in F-02 to F-05 (recommended); tests only, gaps documented as known limits; tests now, fixes as follow-up changes.
  **A:** Tests plus the small fixes (recommended option). → D-01
- **Q (F-02):** What should a signed-in user see when the DB goes away during operation? Options: new code 503 `database_unavailable` with its own de/en text, user stays signed in and on the page, only 401 counts as signed out (recommended); a dedicated "service unavailable" page; keep and test today's behaviour.
  **A:** 503 plus its own message (recommended option). → D-02
- **Q (F-03):** Which failure shall lead to an automatic restart? Options: only a crash/OOM (`kill -9` of the node process from outside), document that `docker kill` and unhealthy do not restart, no new component (recommended); also unhealthy through a watchdog container (ADR); also unhealthy through `init: true` and a self-terminating healthcheck.
  **A:** Only a crash/OOM (recommended option). → D-03
- **Q (F-07):** Where do the container-level chaos tests run? Options: `make chaos` plus a manual/scheduled CI workflow that is not required, always with its own prefix (recommended); extend the required `docker` job; local `make chaos` only; `make chaos` plus a CI workflow on every PR, not required.
  **A (verbatim):** "Gibt es die Möglichkeit mit "make chaos" und in der CI beim commits in branches oder beim erstellen eines PRs die Chaostests auszuführen? Immer ist nicht nötig und würde es verlangsamen. Aber evtl. beim Staging oder eben erstellen des PR wäre es gut. Prüfe das und gib bescheid." → follow-up question, see round 2

### Round 2 (2026-12-17)

Research on the follow-up question to F-07 (GitHub Actions, given to the user before the question): `pull_request` with `types: [opened, reopened, ready_for_review]` runs only when a PR is created, reopened or leaves draft, not on later commits; a label `chaos` (type `labeled`) and `workflow_dispatch` start it again on demand; `push` with `branches-ignore: [main]` would run on every commit (not wanted); the project has no staging environment, the nearest is the release workflow on `main`, where a chaos stage would block every release; the workflow is not a required check (ADR 0018 unchanged); Dependabot PRs also trigger it when opened.

- **Q (F-07):** Which triggers for the new workflow `chaos.yml` (not required, blocks no merge; plus `make chaos` locally with prefix `cardkeeper-chaos`)? Options: PR created/reopened/ready for review + label `chaos` + manual (recommended); additionally as a stage before the release; label and manual only.
  **A:** PR creation + label + manual (recommended option). → D-04
- **Q (F-05):** What is "correct" for missing or broken env variables? Options: clear abort with a message in the log, restart loop accepted and documented, config check as an explicit startup step, `USERS=,` and invalid URL variables rejected too (recommended); abort without loop through another restart policy; test today's behaviour only.
  **A:** Clear abort, loop accepted (recommended option). → D-05
- **Q (F-04):** Which DB failures, and must the app recover without its own restart? Options: stopped, paused, restarted; app works again within 30 s without a restart; a connection timeout so a paused DB gives 503 instead of hanging (recommended); stopped and back only, no timeout; an app restart after a DB outage is accepted.
  **A:** Stopped, paused, restarted (recommended option). → D-06
- **Q (F-08):** Is it enough to check the API answer (status, code) and the translation key in de/en automatically and the visible text by hand (desktop, mobile/Safari)? Options: API + key + manual (recommended); introduce Playwright.
  **A:** API + key + manual (recommended option). → D-07

### Round 3 (2026-12-17)

- **Q (F-09):** Which timeouts towards the DB? Options: 5 s connect + 30 s query (recommended); connect timeout only, a paused DB hangs until it is resumed (documented); one short timeout for both (e.g. 10 s).
  **A:** 5 s connect + 30 s query (recommended option). → D-08
- **Q (F-10):** How does the server recognise "database not reachable"? Options: a fixed list of connection error codes along the error chain, fixed message without host/user, integration test in the required CI against a real closed port (recommended); probe with `SELECT 1` on an unknown error; every unknown DB error = 503.
  **A:** List of known codes (recommended option). → D-09
- **Q (F-12):** What does a signed-in user see on a reload/first open during the outage? Options: error page with the `database_unavailable` text and a "try again" button that reloads; overview alert and error page read the code; cookie stays valid (recommended); show the login page; leave reload and the error page as they are.
  **A:** Error page with the DB text (recommended option). → D-10
- **Q (F-15):** In what are the container chaos tests written? Options: POSIX shell script through `docker exec <app> wget` (recommended); Vitest on the host (needs Node on the host, changes "only Docker on the host"); runner container with the Docker socket.
  **A:** Vitest on the host. → D-11. This revises development-release → Development without a host installation ("only Docker on the host"); follow-up questions in round 4.

### Round 4 (2026-12-17)

- **Q (F-15 follow-up):** Where do the chaos tests live, and what is installed on the host? Options: own package `chaos/` with a small package.json (Vitest, TypeScript only), `make chaos` needs Node 24 + Docker, the exception applies only to `make chaos` (recommended); a third Vitest project in app/ (all app dependencies on the host); back to a shell script.
  **A:** Own package `chaos/` (recommended option). → D-12
- **Q (F-16):** Limits of D-05 (`SKIP_MIGRATIONS=1` with wrong DB password, unset `USERS`, URL variables not passed by the stack)? Options: startup check opens one DB connection and aborts on wrong credentials, unset and empty `USERS` both rejected, URL check as unit test (recommended); D-05 as worded, the `SKIP_MIGRATIONS=1` exception documented, unset `USERS` only a warning as today.
  **A:** D-05 as worded. → D-13
- **Q (F-06/F-19):** How to test network loss to the card databases, rates and image downloads, and a "no connection to the app" text? Options: offline and hang modes in the fakes, codes and timeouts tested deterministically in `make test` and the required CI, new de/en text (recommended); fakes without a new text; additionally a container test with a fake upstream.
  **A:** Fakes + text (recommended option). → D-14
- **Q (F-11, F-13, F-14, F-17, multiple choice):** Which recommendations are accepted? F-11 assert no restart; F-13 kill through a helper container with `--pid=host`; F-14 own committed chaos env file; F-17 sign-out rule as a pure helper.
  **A:** All four. → D-15, D-16, D-17, D-18

### Round 5 (2026-12-17)

- **Q (F-18):** Shall `chaos.yml` also run on an arm64 runner, and which time limits apply? Options: matrix amd64 + arm64, fixed timeout per case, 15 minutes per run (recommended); amd64 in CI, arm64 by hand with `make chaos` on the Pi; amd64 only.
  **A:** amd64 + arm64, 15 min (recommended option). → D-19

### Round 6 (2026-12-17)

- **Q (F-20):** Shall `make chaos` also run on the Pi (production host), which would need Node 24 there? Options: developer host and CI only, the exception named in README/development.md/Makefile, ADR 0001 and operations → Self-hosted unchanged (recommended); also on the Pi, ADR 0001 extended.
  **A:** Developer host only (recommended option). → D-20
- **Q (F-23):** Health endpoint on a paused DB, and how is "works again within 30 s" measured? Options: own query timeout of 3 s for `/api/health`, recovery measured by direct HTTP to `/api/health` from the moment `db` reports healthy (recommended); 30 s for health too, documented.
  **A:** Own short timeout (recommended option). → D-21
- **Q (F-24):** Do a pool-wait timeout and `28P01` count as 503? Options: pool wait 503, `28P01` 500, pool size set explicitly (recommended); both 503; both 500.
  **A:** Pool wait 503, `28P01` 500 (recommended option). → D-22
- **Q (F-21, F-22, F-25, F-26, multiple choice):** Which recommendations are accepted? F-21 `chaos/` in the required CI and Dependabot; F-22 USERS behaviour as today with clarified wording; F-25 new requirement "no internal details in API errors"; F-26 app start with the DB down accepted and documented.
  **A:** All four. → D-23, D-24, D-25, D-26

Decisions D-01 to D-26 confirmed by the user as complete and correct on 2026-12-17; challenge closed.

### Round 7 (2026-12-18, during implementation)

- **Q (F-27):** Shall `make test` and `make dev` get a Compose project and container prefix of their own, and in this change or a separate one?
  **A:** "Ideal wäre einen eigenen präfix. allerdings sollte es möglich sein für Dev-Tests (nicht chaos oder automatisierte tests) die PRD-DB anzuhängen. Das kann aber auch durch manuelle Befehle ermöglicht werden, da es ja spezialisten sind." Separate pull request. → no decision in this change; for this change's test run `make test` is called with `CONTAINER_PREFIX=cardkeeper-dev`.
- **Q (task 5.2):** Is the repository public (free arm64 runner `ubuntu-24.04-arm`)?
  **A:** Yes, public (2026-12-18).

### Round 8 (2026-12-18, verification findings)

- **Q (V-3):** `useApiError` keeps the code check `unauthenticated` instead of `signsOut`, because a wrong password also answers 401?
  **A:** Record the deviation (recommended option). → D-18 deviation note
- **Q (V-7):** Keep PostgreSQL `57P02` (crash shutdown) in the classifier?
  **A:** Keep and add to D-09 (recommended option). → D-09 amendment
- **Q (V-8):** Does the label `chaos` start a run on a draft pull request?
  **A:** Yes, the label runs on drafts (recommended option). → design.md decision 11
- **Q (V-10, V-11):** Accept that the tests were not seen failing first; client-side navigation during an outage?
  **A:** V-10 accepted as documented; V-11: check by hand now, otherwise accepted as open.

### Round 9 (2026-12-18, CI runs on PR #108)

- **Q:** Run #3 failed in the chaos case "restarted" (no request failed during the 2.7 s restart, so the required 503 was never seen); runs #1 and #5 were green. Keep the test, or allow a restart to be bridged?
  **A:** First "nichts machen. Der erneute Testlauf ist ja erfolgreich durch. Oder siehst du da ein Problem?"; after the explanation (the test fails by timing, not by the app) "2 ja": during a restart only 503 may fail, a bridged request with 200 is allowed. → D-15 amendment, operations requirement "Behaviour on a database outage"
- **Q:** ADR 0018 names three required status checks, but GitHub has none (ruleset "Protect main" without status checks, checked through the API by the user).
  **A:** "1a": the user enters the three checks of `tests.yml` as required in the ruleset; ADR 0018 stays. Out of scope of this change.

