# ADR 0033: Grouped Dependabot updates

- **Status:** Accepted
- **Date:** 2026-12-25
- **Origin:** User requirement (user instruction 2026-12-25: bundle the many Dependabot pull requests; agreed to one group each for the runtime and the development dependencies of `app/`, the release tooling, the chaos tests and GitHub Actions, weekly as before, majors and security updates single; issue #155).
- **Specs:** [`development-release`](../../openspec/specs/development-release/spec.md)
- **Amends:** [ADR 0030](0030-chaos-runs-for-dependabot-updates.md) (the branch rule for icons and fonts now applies only to their single pull requests). [ADR 0015](0015-semantic-release-and-versions.md) and [ADR 0031](0031-known-vulnerabilities-and-supply-chain.md) stay unchanged.

## Context

Dependabot opened 51 pull requests in the 30 days before 2026-12-25 (GitHub API): 26 `chore: npm:` for the runtime dependencies of `app/`, 15 `build: release-tooling:` for the root and 10 `build: npm-dev:` for the development dependencies of `app/`; 20 of them on 2026-12-18. Almost all were patch or minor updates. Only Prisma and Vitest were grouped (`.github/dependabot.yml`). Every merged `chore: npm:` pull request gives a patch release and a new image (ADR 0015).

## Decision

- **Groups for minor and patch version updates**, weekly as before:
  - `app/`: `prisma` and `vitest` (unchanged, first), then `runtime` (`dependency-type: production`) and `dev` (`dependency-type: development`).
  - Root: `release-tooling`. `chaos/`: `vitest` (unchanged), then `chaos`. GitHub Actions: `actions`.
  - `app/migrate/` keeps only its `prisma` group; Docker and Compose stay single, they update one image each.
- A dependency goes to the first group it matches, so Prisma and Vitest stay in their own groups.
- **Single pull requests stay** for major updates (`update-types` of the groups are minor and patch) and for security updates (groups apply to version updates by default).
- **Prefixes unchanged:** the `runtime` group carries `chore: npm:`, the `dev` group `build: npm-dev:` (`prefix-development`, a pull request of development dependencies only), the others their prefix of the entry. The release types (ADR 0015) and the skip list of the chaos workflow (ADR 0030) therefore keep working: `runtime` and `chaos` run the chaos tests, `dev`, `release-tooling` and `actions` skip them.
- `.github/tests/supply-chain.test.mjs` checks the groups and their order in `app/`.

## Considered alternatives

- **Monthly instead of weekly for the release tooling and the Actions:** not now (user decision 2026-12-25); the effect of the groups comes first.
- **One group for all of `app/`:** rejected, development updates would carry `chore: npm:` and give a release.
- **Grouping security updates too (`applies-to: security-updates`):** rejected, an urgent fix would wait for the group.

## Consequences

- About 2 to 3 Dependabot pull requests a week instead of 5 to 6, and one patch release a week for the runtime group instead of one per package (estimate from the numbers above).
- One broken package makes the whole group red; it is then taken out with an `ignore` entry or waits for a fixed version. The cause is harder to find than in a single pull request.
- The changelog names the group ("Bump the runtime group …") with the packages in the body of the pull request, not one entry per package.
- Icons and fonts come in the `runtime` group and so run the chaos tests; the branch rule of ADR 0030 skips only their single (major or security) pull requests.

## Sources

- User instruction 2026-12-25 (issue #155)
- GitHub API: Dependabot pull requests of 2026-11-25 to 2026-12-25
- `.github/dependabot.yml`, `.github/workflows/chaos.yml`, `.releaserc.json`
- Dependabot options reference: `groups` with `dependency-type`, `update-types`, `patterns`; a dependency is "included in the first group that it matches"; `applies-to` defaults to version updates
- Title of the grouped pull request #86 ("build: npm-dev: Bump the vitest group in /app with 2 updates"): `prefix-development` applies to a group of development dependencies
