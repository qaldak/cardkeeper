# Operations Specification

## Purpose
Operation of the application: container stack, configuration, check at startup, health endpoint, hardening, reverse proxy and backup. Decisions: [ADR 0001](../../../docs/adr/0001-hosting-self-hosted.md), [ADR 0016](../../../docs/adr/0016-multi-arch-image-native-build.md), [ADR 0018](../../../docs/adr/0018-main-branch-protection.md), [ADR 0022](../../../docs/adr/0022-container-names-with-prefix.md), [ADR 0028](../../../docs/adr/0028-chaos-tests-and-database-outage.md).

## Requirements

### Requirement: Self-hosted in containers
The system SHALL run entirely in containers, only Docker SHALL be needed on the host; the stack consists of `db` (PostgreSQL 16, no published port) and `app` with the volumes `db-data` and `card-images`.
Source: User instruction 2026-10-04 09:59 ("everything via docker/containers"); README §Intro, §Quick start; KONZEPT §Hosting-Varianten | Origin: user requirement

#### Scenario: Start
- GIVEN Docker with Compose v2.24 or newer
- WHEN `docker compose up -d --build` runs
- THEN `db` and `app` run without further installation on the host

### Requirement: Migrations on every start
The system SHALL apply database migrations on every start; `SKIP_MIGRATIONS=1` skips them.
Source: README §Quick start; code app/docker-entrypoint.sh | Origin: derived

#### Scenario: New version
- GIVEN a new migration is present
- WHEN the container starts
- THEN it is applied

### Requirement: Configuration through environment variables
The system SHALL take its settings from environment variables in `.env`, not through the interface; `POSTGRES_PASSWORD`, `APP_DB_PASSWORD`, `SESSION_SECRET` and `USERS` are mandatory.
Source: User instruction 2026-10-10 20:40 ("not in the UI, in the .env"); README §Configuration | Origin: user requirement

#### Scenario: Mandatory value missing
- GIVEN `SESSION_SECRET` is missing
- WHEN the application starts
- THEN it aborts

### Requirement: Default values
The system SHALL use these default values: `APP_PORT` 3000, `APP_BIND_ADDRESS` 127.0.0.1, `PRICE_SOURCE` cardmarket, `MAX_UPLOAD_MB` 5, `CONTAINER_PREFIX` cardkeeper, `APP_DB_NAME` and `APP_DB_USER` cardkeeper.
Source: README §Configuration | Origin: derived

#### Scenario: Port
- GIVEN `APP_PORT` is not set
- WHEN the stack starts
- THEN the app listens on port 3000 at 127.0.0.1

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

### Requirement: Database role without superuser
The system SHALL create an own database role for the app (no superuser) when the data directory is initialised for the first time; a later password change does not change an existing database.
Source: README §Configuration; KONZEPT §Sicherheitskonzept (confirmed by the user 2026-10-23); db/init/10-create-app-role.sh | Origin: user requirement

#### Scenario: Password changed
- GIVEN the database exists
- WHEN `APP_DB_PASSWORD` is changed
- THEN the password of the role stays unchanged

### Requirement: Start banner
The system SHALL write a banner (version, "Release image" or "Local build", Node version, architecture, start time UTC) in English to the log when the container starts; it SHALL NOT be in the README.
Source: User instruction 2026-10-10 21:38, 21:42; code app/docker-entrypoint.sh | Origin: user requirement

#### Scenario: Start
- GIVEN a release image
- WHEN the container starts
- THEN the log contains the banner with "Release image"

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

### Requirement: Hardening and resources
The system SHALL start the app as user `node` with `no-new-privileges` and without capabilities, with `--max-old-space-size=256`, and PostgreSQL with `shared_buffers=128MB` and `max_connections=30`.
Source: Code docker-compose.yml, app/Dockerfile; KONZEPT §Deployment (partly changed) | Origin: derived

#### Scenario: Rights
- GIVEN the app container is running
- WHEN its user is checked
- THEN it is `node`

### Requirement: Reverse proxy
The system SHALL be operated behind a reverse proxy that only forwards and terminates TLS; `client_max_body_size` SHALL be a little above `MAX_UPLOAD_MB`, `X-Forwarded-Proto` SHALL be set.
Source: User instruction 2026-10-07 13:47, 15:31; README §Reverse proxy | Origin: user requirement

#### Scenario: HTTPS
- GIVEN TLS at the proxy with `X-Forwarded-Proto https`
- WHEN a login happens
- THEN the session cookie is `secure`

### Requirement: No telemetry in the containers
The system SHALL switch off telemetry and update notices of the tools in the containers (`CHECKPOINT_DISABLE`, `PRISMA_HIDE_UPDATE_MESSAGE`, `NUXT_TELEMETRY_DISABLED`).
Source: Code app/Dockerfile | Origin: derived

#### Scenario: Image
- GIVEN the built image
- WHEN its environment variables are read
- THEN all three variables are set

### Requirement: Upgrade without logins
The system SHALL take over on the upgrade of a version without logins, after `SESSION_SECRET` and `USERS` are added, the existing "players" as users with the initial password, who keep their cards.
Source: README (7f3d955) §Users and passwords | Origin: derived

#### Scenario: Upgrade
- GIVEN player Anna with 5 cards
- WHEN the new version starts
- THEN Anna is a user with her 5 cards

### Requirement: Backup only manual
The system SHALL leave the backup of the database (`pg_dump`) and the image volume to manual action; the README documents the commands, an automatic backup is not part of the application.
Source: Decision by the user (2026-10-23: manual only); README §Backup; KONZEPT (cron backup, superseded) | Origin: user requirement

#### Scenario: Instructions
- GIVEN the README
- WHEN §Backup is read
- THEN it names `pg_dump` and the image volume

#### Scenario: No cron
- GIVEN the stack is running
- WHEN the services are checked
- THEN there is no service for an automatic backup

### Requirement: Further variables of the app
The system SHALL evaluate `IMAGE_DIR`, `YGOPRODECK_API_URL`, `TCGDEX_API_URL`, `EXCHANGE_RATE_API_URL` and `SKIP_MIGRATIONS`; `docker-compose.yml` does not pass them on from `.env` (the development file only `YGOPRODECK_API_URL`).
Source: Code app/server/lib/config.ts, app/docker-entrypoint.sh, docker-compose.yml, docker-compose.dev.yml; README §Configuration | Origin: derived

#### Scenario: Entry in .env
- GIVEN `TCGDEX_API_URL` is in `.env`
- WHEN the stack starts
- THEN the app does not receive the value

### Requirement: Optional labels for update tools
The system SHALL provide the labels for Watchtower and Diun in an optional file `docker-compose.labels.yml` that `COMPOSE_FILE` in `.env` switches on; without it the stack SHALL carry no such labels.
Source: User instruction 2026-11-02 (settings through `.env`, no conflicts on `git pull`); docker-compose.labels.yml | Origin: user requirement

#### Scenario: Not switched on
- GIVEN `COMPOSE_FILE` is not set
- WHEN the stack starts
- THEN `app` and `db` carry no labels of these tools

#### Scenario: Switched on
- GIVEN `COMPOSE_FILE=docker-compose.yml:docker-compose.labels.yml` in `.env` and `APP_IMAGE=ghcr.io/qaldak/cardkeeper:0.24`
- WHEN the stack starts
- THEN `app` runs that tag and carries the labels for both tools

#### Scenario: Diun filter
- GIVEN the labels are switched on and `DIUN_INCLUDE_TAGS` is not set
- WHEN Diun checks the image
- THEN it reports only versions from 1.0.0 on

### Requirement: Update labels for the database
The system SHALL let Watchtower update `db` within its tag and Diun report only a new PostgreSQL major version (tags `<major>-alpine`), not a changed digest of the known tag.
Source: User instruction 2026-11-02 (Diun for major versions; Watchtower for updates of the same image); docker-compose.labels.yml | Origin: user requirement

#### Scenario: PostgreSQL major
- GIVEN the labels are switched on and `db` runs `postgres:16-alpine`
- WHEN the tag `17-alpine` appears
- THEN Diun reports it, while `16.x-alpine` tags and a new digest of `16-alpine` are not reported

#### Scenario: Patch update
- GIVEN the labels are switched on
- WHEN `postgres:16-alpine` receives a patch release
- THEN Watchtower may update `db`, Diun stays silent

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
