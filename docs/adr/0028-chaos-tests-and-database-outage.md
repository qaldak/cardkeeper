# ADR 0028: Chaos tests at container level and the behaviour on a database outage

- **Status:** Accepted (2026-12-18, merge of pull request #108); CI triggers partly superseded by [ADR 0030](0030-chaos-runs-for-dependabot-updates.md)
- **Date:** 2026-12-17
- **Origin:** User requirement (User instruction 2026-12-17: chaos tests for a database outage, a hard container kill, broken environment variables and network loss); the choices below are user decisions D-01 to D-26 of the change `add-chaos-tests`, recorded in `openspec/changes/archive/2026-12-18-add-chaos-tests/decisions.md`.
- **Specs:** [`operations`](../../openspec/specs/operations/spec.md), [`development-release`](../../openspec/specs/development-release/spec.md), [`user-interface`](../../openspec/specs/user-interface/spec.md), [`users-access`](../../openspec/specs/users-access/spec.md), [`security`](../../openspec/specs/security/spec.md), [`game-adapters`](../../openspec/specs/game-adapters/spec.md)
- **Amended by:** [ADR 0032](0032-no-automatic-labels-and-path-filter-for-chaos-runs.md): the `pull_request` trigger of `chaos.yml` has a path filter, and no tool adds labels automatically, so only the label `chaos` starts a label run.

## Context

Until now the project had unit tests and integration tests against a real PostgreSQL (spec `development-release` → Tests) and one container check in CI (the `docker` job of `tests.yml` starts the image twice). Nothing tested what happens when a part of the running stack fails. The challenge of the change found (challenge.md F-01 to F-26):

- a database outage answered every request with 500 `internal_error`, and the interface signed the user out (`app/app/composables/useAuth.ts`);
- the database client had no timeouts (`app/server/db.ts`), so a paused database could make requests hang;
- the configuration check aborted the start only because of the order of the Nitro plugins;
- Docker's `restart: unless-stopped` restarts a crashed process, but not a manually stopped or `unhealthy` container (assumption, confirmed by the chaos tests);
- `make test` runs in a container without access to Docker, so it cannot stop or kill other containers.

This ADR extends [ADR 0003](0003-postgresql-prisma.md) (PostgreSQL with Prisma) with timeouts and a pool size of the database client. ADR 0001 (only Docker on the host for operation), ADR 0016 (multi-arch image), ADR 0018 (three required checks) and ADR 0022 (container names with a prefix) stay valid.

## Decision

- **Database outage:** an unreachable database (stopped, paused, restarting, no free pool connection) is answered with 503 `database_unavailable` and a fixed message; it is recognised by a fixed list of error codes along the error chain; a wrong password at runtime stays 500 (D-02, D-09, D-22, D-25).
- **Timeouts:** connect and pool wait 5 s, query 30 s, at most 10 connections; the health endpoint has its own 3 s limit (D-08, D-21, D-22).
- **Interface:** only a 401 signs out; a database outage shows its own text, on a reload the error page with "try again"; a call without an answer shows a "no connection" text (D-02, D-10, D-14, D-18).
- **Restart:** only a crash of the process restarts the container; no watchdog (D-03, D-16).
- **Configuration:** checked in an explicit startup step; a bad value ends the start, a restart loop is accepted (D-05, D-13, D-24, D-26).
- **Chaos test level:** a separate package `chaos/` with Vitest that runs on the developer host (Node 24 and Docker) through `make chaos`, and in a workflow `chaos.yml` that is not a required check, triggered when a pull request is opened, reopened or ready for review, by the label `chaos` or manually, on amd64 and arm64, 15 minutes at most. It always uses its own env file, project name, container prefix, port and image tag (`cardkeeper-chaos`) and never a real installation; the hard kill goes through a short-lived helper container with `--pid=host` (D-04, D-11, D-12, D-16, D-17, D-19, D-20).
- **Quality of `chaos/`:** type check in the required job of `tests.yml`, Dependabot entry with prefix `build:` (D-23).
- **Network loss to external services:** tested with offline and hang modes of the fakes, not at container level (D-14).

## Considered alternatives

- Testing only today's behaviour and recording the gaps (D-01): rejected, "errors shown correctly" needs a defined result.
- A watchdog container that restarts `unhealthy` containers (D-03): rejected, new component with Docker socket and more memory on the Pi.
- Chaos tests as a POSIX shell script with Docker only on the host (D-11): rejected by the user in favour of Vitest.
- Chaos tests in the required `docker` job or as a release stage (D-04): rejected, they would slow every pull request or block every release.
- A runner container with the Docker socket (F-07, D-11): rejected, it is root on the host.
- Playwright for the visible texts (D-07): rejected, a heavy new dependency; the texts are checked by hand.

## Consequences

- `make chaos` is the only target that needs Node on the host; it is meant for the developer machine and the CI, not for the production Raspberry Pi (D-20).
- The error shapes of Prisma and pg are now part of the contract; an integration test in the required CI against a closed port catches an update that changes them.
- A query slower than 30 seconds fails; the overview and the CSV export on the Pi must stay below that.
- After a database outage the app recovers by itself; while the app starts with the database down it loops until the database is back.
- The arm64 runner of GitHub must be available for the repository; if not, the workflow runs on amd64 only and the user decides.

## Sources

- User instruction 2026-12-17 (requirement and answers, `openspec/changes/archive/2026-12-18-add-chaos-tests/challenge.md`)
- `openspec/changes/archive/2026-12-18-add-chaos-tests/decisions.md` (D-01 to D-26), `design.md`
- `docker-compose.yml`, `app/Dockerfile`, `app/docker-entrypoint.sh`, `app/server/db.ts`, `app/server/lib/api-errors.ts`, `app/app/composables/useAuth.ts`, `.github/workflows/tests.yml`
