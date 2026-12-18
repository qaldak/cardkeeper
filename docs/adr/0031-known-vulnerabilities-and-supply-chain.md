# ADR 0031: Handling of known vulnerabilities and hardening of the supply chain

- **Status:** Proposed
- **Date:** 2026-12-18
- **Origin:** User requirement (User instruction 2026-12-18: close and fix the vulnerabilities in the repository as far as possible, make the repository as secure as possible, and avoid malicious or insecure software; the verbatim German text is in `openspec/changes/close-vulnerabilities/challenge.md`). The choices below are user decisions D-01 to D-31 of the change `close-vulnerabilities`, recorded in `openspec/changes/close-vulnerabilities/decisions.md`; D-09, D-14 and D-15 are derived.
- **Specs:** [`security`](../../openspec/specs/security/spec.md), [`development-release`](../../openspec/specs/development-release/spec.md)
- **Extends:** [ADR 0015](0015-semantic-release-and-versions.md) (Dockerfile updates now release a patch) and [ADR 0030](0030-chaos-runs-for-dependabot-updates.md) (prefix `chore: docker:`, Prisma CLI of the image from `app/migrate/`). Both stay accepted.

## Context

On 2026-12-18 `npm audit` found 19 known vulnerabilities in `app/` (4 high) and 17 in the release tooling of the root (2 high); `chaos/` had none. GitHub reported 48 on `main` (39 high). The high ones in `app/`:
- `effect` 3.20.0 is pinned exactly by `@prisma/config` 7.10.1, the newest Prisma 7. It ships in the runtime image with the Prisma CLI, which `app/Dockerfile` installed without a lockfile.
- `tar` 7.x comes in through `@vercel/nft` → `@mapbox/node-pre-gyp` `^7.4.0`.

npm offered only downgrades (Prisma 6.12, Nuxt 4.6.3).

No Dependabot pull request for docker, compose or GitHub Actions had ever been merged (git log): `FROM node:${NODE_VERSION}-alpine` hides the image from Dependabot, and a moving tag gives no pull request. A `build:` prefix would not release a patched image anyway (ADR 0015).

Install scripts ran in CI and on the developer host (`make chaos`). The release job kept the personal access token in the checkout while `npm ci` ran the scripts of the release tooling. Actions were referenced by moving tags.

On 2026-10-21 the user decided that the review point "scans" is not implemented (spec `development-release` → Working agreements, [ADR 0021](0021-security-headers-and-cross-site-protection.md)). This decision stays (D-03).

## Decision

- **Scope (D-01):** today's findings are closed as far as possible, plus a lasting guard for the shipped image, the CI and release pipeline and the dependency rules. The application code is not reviewed in this change.
- **Closing rule (D-02, D-20):**
  - A finding is closed by an update, by an `overrides` entry with a version range that passes the required CI, both migration runs and the chaos run, or by a newer base image digest.
  - Prisma and Nuxt are not downgraded, and there is no `apk upgrade`.
- **Record (D-21):**
  - Every override and every accepted finding has a row in `docs/known-vulnerabilities.md`: package, advisory, parent, reachable in the image, date and way out.
  - The rows of a parent are checked again in each Dependabot pull request that updates it, and removed when no longer needed.
  - This ADR holds the rule, the file holds the list.
- **No lasting scans (D-03, D-04):** no audit, image or code scan is added to CI or as a schedule. One manual image scan and `npm audit` per lockfile proved the result of this change.
- **Migration tooling (D-05, D-17, D-18):**
  - The Prisma CLI of the image is installed with `npm ci` from `app/migrate/` and its lockfile. Its install scripts run, as the one exception.
  - The image build fails when its Prisma version differs from `@prisma/client` of `app/` (script `app/migrate/check-version.mjs`, D-27).
  - The runtime image contains no npm, npx or corepack: they are removed after this install (D-31). Nothing at runtime uses them, and the packages bundled in npm had known vulnerabilities.
- **Base image (D-06, D-14, D-19):**
  - Both `FROM` lines name `node:24-alpine` by tag and the same multi-arch index digest.
  - Dockerfile updates carry `chore: docker:` and release a patch, weekly and without cooldown.
  - `postgres` in Compose stays on its tag (Watchtower).
- **Install scripts (D-10, D-24):** a `.npmrc` with `ignore-scripts=true` in `app/`, `app/migrate/` (host installs only, verifier V-6), the root and `chaos/`. CI calls `prisma generate` and `nuxt prepare` explicitly.
- **Cooldown (D-25, D-15):** npm and GitHub Actions version updates wait 3 days. GitHub documents that security updates are not delayed; they are relied on only where they are enabled in GitHub.
- **Actions (D-08, D-29):** every action and reusable workflow from another repository is referenced by its full commit SHA with the version as a comment, kept current by Dependabot. Local `./` references stay paths.
- **Release token (D-07, D-23):**
  - No checkout of the release workflow keeps the credentials, and the token goes only to the semantic-release step.
  - The unused bootstrap tag step is removed.
- **Configuration tests (D-26):** `.github/tests/supply-chain.test.mjs` checks these rules in the configuration (pins, `.npmrc`, Dependabot entries, release token, a record row for each override) in the required job. It is a consistency check, not a vulnerability scan.
- **Other (D-09, D-11, D-12):** one `fix:` pull request. GitHub settings and a SECURITY.md are out of scope. The docs point to the maintained Watchtower fork `nicholas-fedor/watchtower`.

## Considered alternatives

- Only a one-off fix (F-01): rejected, outdated with the next advisory.
- Lasting dependency and image scans in CI (F-02): rejected by the user, the decision of 2026-10-21 stays.
- Downgrades with `npm audit fix --force` (F-03): rejected, they contradict Prisma 7 and Nuxt 4 (ADR 0002, ADR 0003).
- Copying the Prisma CLI out of the build stage (F-04): rejected, its dependencies would be picked by hand.
- `apk upgrade` in the Dockerfile (F-19): rejected, builds would no longer be reproducible.
- Replacing the personal access token by a fine-grained token or a GitHub App (F-08): not chosen in this change.
- Flags on each `npm ci` instead of `.npmrc` (F-24): rejected, easy to lose and not effective on the host.
- A cooldown for Docker as well (F-25): rejected, the base image has no security updates, so a delay would only hold back fixes.

## Consequences

- Base image patches reach the published image. Close to weekly patch releases are accepted, each with one chaos run and one Watchtower pull.
- Overrides and accepted findings are visible in one file, and each is re-checked when its parent changes. Nothing re-checks them otherwise, because there is no scan.
- A future dependency that needs an install script fails the required CI visibly. The fix is an explicit step, never a global re-enable.
- A fresh fork without version tags would start at 1.0.0. Not supported; this repository has tags.
- Whether Dependabot updates the digest of an unchanged tag is checked by hand after the merge.

## Sources

- User instruction 2026-12-18 (requirement and answers, `openspec/changes/close-vulnerabilities/challenge.md`)
- `openspec/changes/close-vulnerabilities/decisions.md` (D-01 to D-31), `design.md`
- `npm audit` of `app/`, the root and `chaos/` on 2026-12-18; GitHub's count on `git push` of 2026-12-18
- GitHub docs, 2026-12-18: Dependabot options reference (`cooldown`), supported ecosystems (SHA pins, version comment); dependabot-core `docker/README.md` (digest pins)
- `app/Dockerfile`, `app/package-lock.json`, `package-lock.json`, `.github/dependabot.yml`, `.github/workflows/*.yml`, git log of the Dependabot pull requests
