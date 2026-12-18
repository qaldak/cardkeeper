# Proposal: close-vulnerabilities

## Why

On 2026-12-18 `npm audit` found 19 known vulnerabilities in `app/` (4 high) and 17 in the release tooling (2 high), and GitHub reported 48 on `main` (39 high). Some of them ship in the published image: `effect` 3.20.0 comes in through the Prisma CLI of the runtime image. The user asked on 2026-12-18 to close the vulnerabilities as far as possible, to make the repository as secure as possible, and to avoid malicious or insecure software (`challenge.md`). The repository has no rule for vulnerabilities without an upstream fix. Base image patches never reach the published image: no Dependabot pull request for docker, compose or Actions was ever merged (git log). Install scripts and the release token are exposed to any compromised package.

## What Changes

- Close today's findings where a compatible version or a range override exists and CI proves it; record the rest with package, advisory, reachability and date in `docs/known-vulnerabilities.md`. Each Dependabot update of a parent package re-checks the record (D-02, D-20, D-21). No downgrade of Prisma or Nuxt.
- The Prisma CLI of the runtime image is installed from its own lockfile in `app/migrate/`. The Docker build stops when its version differs from `@prisma/client` (D-05, D-17). Its install scripts stay on as the one exception (D-18).
- The Node base image is pinned by tag and multi-arch digest in both `FROM` lines. Dockerfile updates become `chore:` (patch release), so a patched base image is published (D-06, D-14, D-19).
- Install scripts are switched off by a `.npmrc` in `app/`, the root and `chaos/`; CI calls `prisma generate` and `nuxt prepare` explicitly (D-10, D-24).
- Dependabot holds back npm and Actions version updates for 3 days; Docker gets no cooldown (D-19, D-25).
- All GitHub Actions are pinned by full commit SHA with a version comment (D-08).
- The release job no longer keeps the token in the checkout and installs the tooling without install scripts. The unused bootstrap tag step is removed (D-07, D-23).
- The docs point to the maintained Watchtower fork (D-12).
- No lasting scans: the decision of 2026-10-21 stays (D-03). One manual image scan and `npm audit` prove the result (D-04). A temporary workflow dry-runs the release before the merge (D-13, D-22).

## Capabilities

### New Capabilities

(none; the requirements go into the existing `security` and `development-release` specs)

### Modified Capabilities

- `security`: new requirement on known vulnerabilities in what ships and how they are closed or recorded.
- `development-release`:
  - "Dependency updates" is modified: `app/migrate/`, Dockerfile updates as `chore:`, cooldown.
  - "Chaos runs for dependency updates" is modified: scenario "Runtime update" names `chore: docker:` (D-16).
  - New requirements on install scripts, pinned base image, migration tooling from a lockfile, pinned actions and the release token.

## Impact

- **Image:** `app/Dockerfile`, `app/.dockerignore`, the new `app/migrate/package.json`, `package-lock.json` and `check-version.mjs`, `app/package.json` and its lockfile (overrides).
- **Root:** `package.json` and `package-lock.json` (overrides), `.npmrc` files.
- **Tests:** the new `.github/tests/supply-chain.test.mjs` and `prisma-version.test.mjs` in the required job (D-26, D-27).
- **CI and Dependabot:** `.github/dependabot.yml`, `.github/workflows/tests.yml`, `release.yml` and `chaos.yml` (SHA pins, install steps), `Makefile` (comment only, if needed).
- **Docs:** `docs/known-vulnerabilities.md` (new), ADR 0031 (new), ADR 0030 (amendment note), README §Releases and §Updates, `docker-compose.labels.yml` (comment), `docs/ARCHITECTURE.md`, `openspec/config.yaml` (ADR range).
- **Not changed:**
  - Application code and API.
  - The required checks (ADR 0018) and the Watchtower label of `db`.
- **Release:** pull request type `fix:`, so a patch release, because the image changes (D-09).
