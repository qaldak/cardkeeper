## MODIFIED Requirements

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

## ADDED Requirements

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
