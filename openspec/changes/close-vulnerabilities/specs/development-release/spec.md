## MODIFIED Requirements

### Requirement: Dependency updates
The system SHALL run Dependabot weekly for npm (`app/`, `app/migrate/`, root, `chaos/`), Dockerfile, Compose and Actions; production updates (also `app/migrate/`, Dockerfile) SHALL carry `chore:` (patch release), the others `build:` (no release); Prisma and Vitest grouped; majors of Node, PostgreSQL, TypeScript ignored.
Source: README §Releases; dependabot.yml; User instruction 2026-12-17, 2026-12-18; D-23 of add-chaos-tests; D-05, D-06 of close-vulnerabilities | Origin: user requirement

#### Scenario: Dev update
- GIVEN a dev dependency update
- WHEN it is merged
- THEN no release is created

#### Scenario: Chaos package
- GIVEN a new Vitest version
- WHEN Dependabot checks `chaos/`
- THEN it opens a pull request with the prefix `build:`

#### Scenario: Base image
- GIVEN a new digest of the Node base image named in `app/Dockerfile`
- WHEN Dependabot checks the Dockerfile
- THEN it opens a pull request titled `chore: docker: …`
- AND its merge creates a patch release

#### Scenario: Migration tooling
- GIVEN a new Prisma version
- WHEN Dependabot checks `app/migrate/`
- THEN it opens a pull request with the prefix `chore:`

### Requirement: Chaos runs for dependency updates
The system SHALL skip the chaos workflow for a pull request opened by Dependabot that updates development or release tooling, GitHub Actions, icons or fonts, run it for every other Dependabot update and always for Prisma, and run it on the label `chaos` or a manual start; the categories follow the prefixes in `dependabot.yml`.
Source: User instruction 2026-12-18; D-01, D-02, D-05 to D-08, D-11 of limit-chaos-runs; D-16 of close-vulnerabilities; ADR 0030 | Origin: user requirement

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
- GIVEN a pull request of Dependabot titled `chore: npm: Bump vue …`, `chore: docker: …`, `build: compose: …` or `build: npm-chaos: …`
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

## ADDED Requirements

### Requirement: Cooldown for version updates
The system SHALL let Dependabot propose a new npm or GitHub Actions version only 3 days after its release; Docker and Compose updates, and security updates where they are enabled in GitHub, SHALL NOT wait.
Source: User instruction 2026-12-18; D-10, D-15, D-19, D-25 of close-vulnerabilities; GitHub docs, Dependabot options reference (cooldown) | Origin: user requirement

#### Scenario: Fresh npm release
- GIVEN a new eslint version was published one day ago
- WHEN Dependabot checks `app/`
- THEN it opens no pull request for that version

#### Scenario: New base image digest
- GIVEN a new digest of the Node base image was published one day ago
- WHEN Dependabot checks the Dockerfile
- THEN it opens the pull request

### Requirement: Install scripts switched off
The system SHALL install npm packages in `app/`, the root and `chaos/` without running install scripts, also on a developer host, and SHALL run the needed generation steps (`prisma generate`, `nuxt prepare`) explicitly; the only exception SHALL be the Prisma CLI of the runtime image.
Source: User instruction 2026-12-18; D-10, D-18, D-24 of close-vulnerabilities | Origin: user requirement

#### Scenario: Install in CI
- GIVEN a dependency of `app/` with an install script
- WHEN the required CI installs the packages of `app/`
- THEN the install script does not run
- AND lint, type check and all tests pass

#### Scenario: Chaos tests on the host
- GIVEN Docker and Node 24 on the developer host
- WHEN `make chaos` installs the packages of `chaos/`
- THEN no install script runs

#### Scenario: Prisma CLI of the image
- GIVEN the runtime image is built
- WHEN the Prisma CLI is installed into it
- THEN its install scripts run
- AND the migrations are applied at the start of the container

### Requirement: Base image pinned by digest
The system SHALL name the Node base image in every `FROM` of `app/Dockerfile` by tag and the same multi-arch index digest; the `postgres` image of `docker-compose.yml` SHALL stay on its tag.
Source: User instruction 2026-12-18; D-06, D-14 of close-vulnerabilities; ADR 0016; operations → Update labels for the database | Origin: user requirement

#### Scenario: Both architectures
- GIVEN the digest in `app/Dockerfile`
- WHEN the image is built for amd64 and arm64
- THEN both builds use that digest and succeed

#### Scenario: Database image
- GIVEN `docker-compose.yml`
- WHEN the image of `db` is read
- THEN it is `postgres:16-alpine` without a digest

### Requirement: Migration tooling from its own lockfile
The system SHALL install the Prisma CLI of the runtime image with `npm ci` from the lockfile in `app/migrate/`, and the image build SHALL fail when that Prisma version differs from `@prisma/client` in `app/package.json`.
Source: User instruction 2026-12-18; D-05, D-17, D-18 of close-vulnerabilities | Origin: user requirement

#### Scenario: Versions differ
- GIVEN `prisma` in `app/migrate/package-lock.json` differs from `@prisma/client` in `app/package.json`
- WHEN the image is built
- THEN the build fails with a message that names both versions

#### Scenario: Versions equal
- GIVEN both versions are equal
- WHEN the image is built and started against an empty and then a migrated database
- THEN the migrations are applied the first time and none are pending the second time

### Requirement: Actions pinned by commit
The system SHALL reference every action and reusable workflow from another repository in `.github/workflows/` by its full commit SHA, with its version as a comment on the same line; a local reference starting with `./` SHALL stay a path.
Source: User instruction 2026-12-18; D-08, D-29 of close-vulnerabilities; GitHub docs, supported ecosystems (SHA pins, version comment) | Origin: user requirement

#### Scenario: Workflow files
- GIVEN the files in `.github/workflows/`
- WHEN their `uses:` lines are read
- THEN each reference to another repository names a 40-character commit SHA followed by a version comment
- AND `./.github/workflows/tests.yml` in `release.yml` stays a local path

#### Scenario: Update of an action
- GIVEN a new release of a pinned action
- WHEN Dependabot opens its pull request
- THEN SHA and version comment are both updated

### Requirement: Release token only for the release step
The release workflow SHALL check out the repository without keeping the credentials, install the release tooling without install scripts, and give the token only to the step that runs semantic-release.
Source: User instruction 2026-12-18; D-07, D-23 of close-vulnerabilities; ADR 0018 | Origin: user requirement

#### Scenario: Install of the release tooling
- GIVEN the release job on `main`
- WHEN it installs the release tooling
- THEN the git configuration of the checkout holds no token and no install script runs

#### Scenario: Release
- GIVEN a `fix:` commit on `main`
- WHEN semantic-release runs with the token
- THEN it pushes the release commit and the tag as before
