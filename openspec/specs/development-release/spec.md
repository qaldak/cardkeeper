# Development and Release Specification

## Purpose
Development and publishing: local development in containers, tests, CI, automatic releases, dependency updates, license and working agreements of the user. Decisions: [ADR 0015](../../../docs/adr/0015-semantic-release-and-versions.md), [ADR 0016](../../../docs/adr/0016-multi-arch-image-native-build.md), [ADR 0017](../../../docs/adr/0017-license-polyform-noncommercial.md), [ADR 0018](../../../docs/adr/0018-main-branch-protection.md), [ADR 0024](../../../docs/adr/0024-english-for-code-and-docs.md), [ADR 0028](../../../docs/adr/0028-chaos-tests-and-database-outage.md), [ADR 0029](../../../docs/adr/0029-delivery-harness.md), [ADR 0030](../../../docs/adr/0030-chaos-runs-for-dependabot-updates.md), [ADR 0031](../../../docs/adr/0031-known-vulnerabilities-and-supply-chain.md), [ADR 0032](../../../docs/adr/0032-no-automatic-labels-and-path-filter-for-chaos-runs.md), [ADR 0033](../../../docs/adr/0033-grouped-dependabot-updates.md).

## Requirements

### Requirement: Development without a host installation
The system SHALL allow development in containers (sources as a bind mount, `node_modules` in a volume), controlled through `make dev`, `test`, `lint`, `typecheck`, `migration` and `shell`; only `make chaos` SHALL need Node 24 besides Docker, on the developer host.
Source: User instruction 2026-10-04 09:59 ("no local installation on the host"), 2026-12-17; decisions D-11, D-12, D-20 of add-chaos-tests | Origin: user requirement

#### Scenario: Dev
- GIVEN only Docker on the host
- WHEN `make dev` runs
- THEN the development environment starts

#### Scenario: Chaos tests
- GIVEN Docker and Node 24 on the developer host
- WHEN `make chaos` runs
- THEN it installs only the packages of `chaos/` and runs the chaos tests

### Requirement: Testing a branch next to the installation
The system SHALL allow testing a branch next to the real installation under another project name (own containers and volumes, `CONTAINER_PREFIX`).
Source: User instruction 2026-10-05 18:57; 2026-10-06 13:12 (prefix); docs/development.md | Origin: user requirement

#### Scenario: Second stack
- GIVEN a running installation
- WHEN a branch is started with `-p cardkeeper-test`
- THEN container and volume names do not collide

### Requirement: Tests
The system SHALL run unit tests for pure logic and integration tests against a real PostgreSQL with fake card APIs that can also refuse or not answer; integration tests SHALL use `TEST_DATABASE_URL` and never `DATABASE_URL`; a coverage script (`npm run test:coverage`, v8, without a threshold) SHALL be present.
Source: README (7f3d955) §Tests; User instruction 2026-10-21 (review, coverage), 2026-12-17 (network loss); decision D-14 of add-chaos-tests | Origin: user requirement

#### Scenario: Test database
- GIVEN `TEST_DATABASE_URL` points to `cardkeeper_test`
- WHEN integration tests run
- THEN the development database is untouched

#### Scenario: Card database offline
- GIVEN the fake card API is switched to offline
- WHEN an integration test searches a card
- THEN it receives 502 `upstream_unreachable`

#### Scenario: Database closed
- GIVEN a database URL that points to a closed port
- WHEN an integration test calls the API
- THEN it receives 503 `database_unavailable`

### Requirement: Continuous integration
The system SHALL run in the required CI (`tests.yml`) lint, type check (also for tests and `chaos/`), all tests with PostgreSQL, the Docker build and the Compose validation on every pull request and as the first stage of every release; the chaos workflow SHALL NOT be required.
Source: README (7f3d955) §Tests; User instruction 2026-10-10 22:40, 2026-12-17; decisions D-04, D-23 of add-chaos-tests | Origin: user requirement

#### Scenario: Type error
- GIVEN a type error in a test
- WHEN the CI runs
- THEN the type check fails

#### Scenario: Type error in the chaos tests
- GIVEN a type error in `chaos/`
- WHEN the required CI runs on a pull request
- THEN the type check fails

### Requirement: Automatic releases
The system SHALL determine on a push to `main` with semantic-release the version from Conventional Commits, create `CHANGELOG.md`, `app/package.json`, tag and GitHub release, and publish the image as `X.Y.Z`, `X.Y`, `X` and `latest`.
Source: User instruction 2026-10-04 10:00 (question round "Docker images"); README §Releases | Origin: user requirement

#### Scenario: Feature
- GIVEN a commit `feat: …` on `main`
- WHEN the release workflow runs
- THEN a new minor version with a tag is created

### Requirement: Only minor and patch
The system SHALL by default produce only minor and patch versions and a major version only for an explicit breaking change; the count starts at 0.1.0.
Source: User instruction 2026-10-10 20:58 ("feature or breaking change?"); README §Releases | Origin: user requirement

#### Scenario: New setting
- GIVEN an optional new setting
- WHEN it is released
- THEN it is a minor release

### Requirement: Squash merge determines the version
The system SHALL use on a squash merge the pull request title (`feat: …`) as the commit message for the versioning.
Source: User instruction 2026-10-04 10:57–14:41; README §Releases | Origin: derived

#### Scenario: Title
- GIVEN a PR with the title `fix: …`
- WHEN it is merged
- THEN a patch release is created

### Requirement: Dependency updates
The system SHALL run Dependabot weekly for npm (`app/`, root, `chaos/`), Dockerfile, Compose and Actions; production updates SHALL carry `chore:` (patch release), the others `build:` (no release), Prisma and Vitest are grouped, majors of Node, PostgreSQL, TypeScript and Prisma are ignored.
Source: README §Releases; code .github/dependabot.yml; User instruction 2026-12-17, decision D-23 of add-chaos-tests; User instruction 2026-12-25 (#142, #143) | Origin: user requirement

#### Scenario: Dev update
- GIVEN a dev dependency update
- WHEN it is merged
- THEN no release is created

#### Scenario: Prisma major
- GIVEN a new major version of `prisma` or `@prisma/client`
- WHEN Dependabot checks `app/` or `app/migrate/`
- THEN it opens no pull request for it

#### Scenario: Chaos package
- GIVEN a new Vitest version
- WHEN Dependabot checks `chaos/`
- THEN it opens a pull request with the prefix `build:`

### Requirement: Grouped dependency updates
Dependabot SHALL bundle the minor and patch version updates of each directory into one pull request per group (`app/`: Prisma, Vitest, `runtime`, `dev`; root: `release-tooling`; `chaos/`: Vitest, `chaos`; Actions: `actions`); major updates and security updates SHALL stay single pull requests.
Source: User instruction 2026-12-25 (issue #155); `.github/dependabot.yml`; ADR 0033 | Origin: user requirement

#### Scenario: Grouped minor and patch updates
- GIVEN new minor or patch versions of several runtime dependencies of `app/`
- WHEN Dependabot checks `app/` in its weekly run
- THEN it opens one pull request titled `chore: npm: …` for the group `runtime`

#### Scenario: Major or security update
- GIVEN a new major version of a dependency that is not ignored, or a security update
- WHEN Dependabot checks its directory
- THEN it opens a pull request of its own for it

### Requirement: License
The system SHALL be under the PolyForm Noncommercial License 1.0.0 (earlier versions under AGPL v3), without a contribution notice or CLA.
Source: User instruction 2026-10-07 15:31, 15:51–15:53; README §License | Origin: user requirement

#### Scenario: License text
- GIVEN the repository
- WHEN the license file is read
- THEN it is PolyForm Noncommercial 1.0.0

### Requirement: Code and documentation in English
The system SHALL keep code comments, the README, the specifications, the decision records and the architecture overview in English; the historical initial concept `docs/KONZEPT.md` stays in German.
Source: User instruction 2026-10-04 09:59 ("exclusively English… also for the README"); User instruction 2026-10-27 (specifications and decision records also in English) | Origin: user requirement

#### Scenario: Comment
- GIVEN new code
- WHEN a comment is written
- THEN it is in English

### Requirement: Working agreements
The development SHALL ask questions before executing and use meaningful branch names; the review points soft delete, splitting `cards.ts` and scans are not implemented.
Source: User instruction 2026-10-04 09:59; 2026-10-06 08:00; 2026-10-21 14:37 | Origin: user requirement

#### Scenario: Branch
- GIVEN a new change
- WHEN a branch is created
- THEN it has a meaningful name

### Requirement: Branch names with the type spelled out
The development SHALL name a branch `<type>/<short-name>` with the type spelled out (`feature/`, `fix/`, `build/`, `chore/`, `test/`, `docs/`, `refactor/`, `perf/`, `style/`, `ci/`) and SHALL NOT abbreviate it (no `feat/`); the type is the one of the change.
Source: User instruction 2026-11-07 (`feature/` instead of `feat/`; fix/, build/, chore/, test/ and further types as examples); README §Releases (commit types) | Origin: user requirement

#### Scenario: New function
- GIVEN a new function "manual card entry"
- WHEN its branch is created
- THEN it is called `feature/manual-card-entry`

#### Scenario: Other types
- GIVEN a bug fix, a build change or a documentation change
- WHEN the branch is created
- THEN it starts with `fix/`, `build/` or `docs/`

### Requirement: Chaos tests
The system SHALL provide container chaos tests in `chaos/`, run by `make chaos` and the workflow `chaos.yml` (PR opened, reopened, ready for review, unless a skipped Dependabot update; label `chaos`; manual; amd64 and arm64; 15 min at most), with an own env file and names `cardkeeper-chaos`, never touching an installation.
Source: User instruction 2026-12-17, 2026-12-18 (Dependabot); D-04, D-12, D-17, D-19 of add-chaos-tests; D-01, D-03 of limit-chaos-runs | Origin: user requirement

#### Scenario: Pull request opened
- GIVEN a new pull request of a person, or a Dependabot update that is not skipped
- WHEN it is opened
- THEN the chaos workflow runs on amd64 and arm64

#### Scenario: Later commit
- GIVEN an open pull request
- WHEN a further commit is pushed
- THEN the chaos workflow does not run

#### Scenario: Label
- GIVEN an open pull request
- WHEN the label `chaos` is added
- THEN the chaos workflow runs

#### Scenario: Failure does not block
- GIVEN the chaos workflow fails
- WHEN the pull request is merged
- THEN the merge is not blocked by it

#### Scenario: Installation next to it
- GIVEN a stack `cardkeeper` runs on the same host
- WHEN `make chaos` runs
- THEN the containers, volumes and image tags of `cardkeeper` are unchanged

### Requirement: Requirements challenged before implementation
A new function SHALL go through the delivery harness: the requirement is checked against specs, ADRs and code, open questions are answered, decisions and revised earlier decisions are documented and the tests are planned; the implementation SHALL start only after the user's approval.
Source: User instruction 2026-12-17; ADR 0029; harness/ | Origin: user requirement

#### Scenario: Contradiction with an existing requirement
- GIVEN a new requirement that contradicts an existing requirement
- WHEN it is challenged
- THEN the user is asked whether to keep or revise the existing one
- AND the decision is documented, a revised requirement as MODIFIED or REMOVED

#### Scenario: Conflict with an ADR
- GIVEN a new requirement that conflicts with an ADR
- WHEN the user decides to revise the ADR
- THEN a new ADR supersedes it and the old one is marked as superseded

#### Scenario: No code before the approval
- GIVEN a change whose test plan the user has not yet approved
- WHEN code outside the specs and ADRs is to be changed on its branch
- THEN the change is refused

### Requirement: Chaos runs for dependency updates
The system SHALL skip the chaos workflow for a pull request opened by Dependabot that updates development or release tooling, GitHub Actions, icons or fonts, run it for every other Dependabot update and always for Prisma, and run it on the label `chaos` or a manual start; the categories follow the prefixes in `dependabot.yml`.
Source: User instruction 2026-12-18; decisions D-01, D-02, D-05 to D-08, D-11 of limit-chaos-runs-for-dependabot; ADR 0030 | Origin: user requirement

#### Scenario: Development tooling
- GIVEN a pull request of Dependabot titled `build: npm-dev: Bump eslint …`
- WHEN it is opened
- THEN the chaos job is skipped

#### Scenario: Release tooling
- GIVEN a pull request of Dependabot titled `build: release-tooling: Bump semantic-release …`
- WHEN it is opened
- THEN the chaos job is skipped

#### Scenario: GitHub Actions
- GIVEN a pull request of Dependabot on a branch starting with `dependabot/github_actions/`
- WHEN it is opened
- THEN the chaos job is skipped

#### Scenario: Icons and fonts
- GIVEN a pull request of Dependabot titled `chore: npm: …` on a branch starting with `dependabot/npm_and_yarn/app/iconify-json/` or `dependabot/npm_and_yarn/app/fontsource/`
- WHEN it is opened
- THEN the chaos job is skipped

#### Scenario: Runtime update
- GIVEN a pull request of Dependabot titled `chore: npm: Bump vue …`, `build: docker: …`, `build: compose: …` or `build: npm-chaos: …`
- WHEN it is opened
- THEN the chaos workflow runs on amd64 and arm64

#### Scenario: Prisma
- GIVEN a pull request of Dependabot titled `build: npm-dev: …` on a branch whose name contains `prisma`
- WHEN it is opened
- THEN the chaos workflow runs

#### Scenario: Pull request of a person
- GIVEN a pull request of a person titled `build: npm-dev: …`
- WHEN it is opened
- THEN the chaos workflow runs

#### Scenario: Label on a skipped update
- GIVEN a skipped pull request of Dependabot
- WHEN the label `chaos` is added
- THEN the chaos workflow runs

### Requirement: Chaos runs only for changes of the stack
A pull request SHALL start the chaos workflow only when it changes `app/` outside `app/tests/`, `chaos/`, `docker-compose.yml`, the `Makefile` or `.github/workflows/chaos.yml`; the manual start stays possible for every branch.
Source: User instruction 2026-12-25 (path filter, issue #141); `.github/workflows/chaos.yml`; ADR 0032 | Origin: user requirement

#### Scenario: Documentation only
- GIVEN a pull request that changes only `docs/`, `openspec/`, `harness/` or `README.md`
- WHEN it is opened
- THEN the chaos workflow does not run

#### Scenario: Change of the app
- GIVEN a pull request that changes `app/server/db.ts`
- WHEN it is opened
- THEN the chaos workflow runs on amd64 and arm64

#### Scenario: Tests of the app only
- GIVEN a pull request that changes only files in `app/tests/`
- WHEN it is opened
- THEN the chaos workflow does not run

### Requirement: No automatic labels on pull requests
Dependabot and semantic-release SHALL add no labels to pull requests, so that the label `chaos` is the only label that starts the chaos workflow and no other label creates a skipped run.
Source: User instruction 2026-12-25 (issue #141); `.github/dependabot.yml` (`labels: []`), `.releaserc.json` (`releasedLabels: false`); ADR 0032 | Origin: user requirement

#### Scenario: Dependabot pull request
- GIVEN Dependabot opens a pull request
- WHEN it is opened
- THEN it carries no label
- AND the chaos workflow has no run for a label

#### Scenario: Release
- GIVEN a pull request was merged and semantic-release publishes a version
- WHEN the release is created
- THEN the pull request gets no label `released`
