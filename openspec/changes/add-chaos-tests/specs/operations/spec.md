# Spec Delta

## MODIFIED Requirements

### Requirement: Health endpoint
The system SHALL return 200 under `GET /api/health` only when the database answers within 3 seconds, and 503 `database_unavailable` when it is not reachable; the image SHALL contain a Docker `HEALTHCHECK`.
Source: Code app/server/api/health.get.ts, app/Dockerfile; User instruction 2026-12-17 (chaos tests), decisions D-02, D-21 of add-chaos-tests | Origin: user requirement

#### Scenario: Database off
- GIVEN the database is not reachable
- WHEN `/api/health` is called
- THEN the answer is 503 with the code `database_unavailable`

#### Scenario: Database paused
- GIVEN the database container is paused
- WHEN `/api/health` is called
- THEN the answer is 503 within 5 seconds, before the Docker probe gives up

### Requirement: Check of the configuration at startup
The system SHALL check at startup, before serving requests, `SESSION_SECRET` (32+ characters), a set `USERS` (one valid name at least), `DISPLAY_CURRENCY` (3 letters), positive limits, `PRICE_REFRESH_*` and the service URLs, and end with a message on errors.
Source: Code app/server/lib/config.ts, duration.ts; test config.test.ts; User instruction 2026-12-17, decisions D-05, D-13, D-24 of add-chaos-tests | Origin: user requirement

#### Scenario: Too short
- GIVEN `SESSION_SECRET` has 10 characters
- WHEN the application starts
- THEN it aborts with a message

#### Scenario: Users without a valid name
- GIVEN `USERS=,`
- WHEN the application starts
- THEN it aborts with a message that names `USERS`

#### Scenario: Invalid URL
- GIVEN `TCGDEX_API_URL=not a url`
- WHEN the configuration is read
- THEN it is rejected with a message that names `TCGDEX_API_URL`

#### Scenario: Unset users outside Compose
- GIVEN the image is started without `USERS` and users exist
- WHEN the application starts
- THEN it starts; a warning appears only when no user exists

#### Scenario: Wrong database password
- GIVEN `APP_DB_PASSWORD` does not match the database role
- WHEN the container starts
- THEN the migrations fail, the container ends with the error in the log and Docker starts it again until the password is fixed; with `SKIP_MIGRATIONS=1` the app starts and requests fail with 500

## ADDED Requirements

### Requirement: Behaviour on a database outage
The system SHALL answer an API request that needs the database with 503 `database_unavailable` while it is stopped, paused or has no free connection, fail only with that answer while it restarts, and work again within 30 s after it is healthy without restarting the app; a wrong password at runtime stays 500.
Source: User instruction 2026-12-17 ("DB im Betrieb wegfällt"), 2026-12-18 (restart); decisions D-02, D-06, D-09, D-15, D-21, D-22, D-26 of add-chaos-tests | Origin: user requirement

#### Scenario: Database stopped
- GIVEN the app runs and the `db` container is stopped
- WHEN the overview is requested through the API
- THEN the answer is 503 `database_unavailable`, not a refused connection

#### Scenario: Database paused
- GIVEN the `db` container is paused
- WHEN a card list is requested
- THEN the answer is 503 `database_unavailable` after at most 30 seconds

#### Scenario: Database back
- GIVEN the database was stopped, paused or restarted
- WHEN it reports healthy again
- THEN `/api/health` answers 200 within 30 seconds and the app container was not restarted

#### Scenario: Wrong password at runtime
- GIVEN the password of the database role is changed while the app runs
- WHEN a new connection is opened
- THEN the answer is 500 `internal_error` and the log names the cause

#### Scenario: App start while the database is down
- GIVEN the database is not reachable
- WHEN the app container starts
- THEN the migrations fail, the container ends and Docker starts it again until the database is back

### Requirement: Timeouts of the database client
The system SHALL give up opening a database connection or waiting for a free one after 5 seconds and a query after 30 seconds, and SHALL use at most 10 connections at a time.
Source: User instruction 2026-12-17 (chaos tests); decisions D-08, D-22 of add-chaos-tests; extends ADR 0003 | Origin: user requirement

#### Scenario: Long query
- GIVEN a CSV export whose query takes 20 seconds
- WHEN it is requested
- THEN it is delivered

#### Scenario: No answer
- GIVEN the database accepts no connection and does not refuse it
- WHEN a request needs the database
- THEN it ends with 503 `database_unavailable` after about 5 seconds

### Requirement: Restart after a crash
The system SHALL start the app container again when its process ends unexpectedly (crash, `kill -9`, out of memory); a manual stop (`docker stop`, `docker kill`) and the status `unhealthy` SHALL NOT start it again.
Source: User instruction 2026-12-17 ("harter Container-Kill … automatisch ein Restart"); docker-compose.yml (`restart: unless-stopped`); decisions D-03, D-16 of add-chaos-tests | Origin: user requirement

#### Scenario: Crash
- GIVEN the app runs
- WHEN its process is killed with `kill -9`
- THEN the container runs again and `/api/health` answers 200

#### Scenario: Manual stop
- GIVEN the app runs
- WHEN `docker stop` or `docker kill` is used
- THEN the container stays stopped

#### Scenario: Unhealthy
- GIVEN the app container is `unhealthy` because the database is down
- WHEN the health check keeps failing
- THEN the container is not started again
