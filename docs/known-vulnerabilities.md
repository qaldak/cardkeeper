# Known vulnerabilities

Every npm `overrides` entry, and every known vulnerability that can't be closed, has one row here ([ADR 0031](adr/0031-known-vulnerabilities-and-supply-chain.md); spec `security` → Vulnerabilities that stay open are recorded and re-checked). The rule (decisions D-02, D-20, D-21 of the change `close-vulnerabilities`):

- **Closing:** a vulnerability is closed by an update inside the declared ranges, by an `overrides` entry with a version range that passes the required CI, both migration runs and the chaos run, or, for an Alpine package of the image, by a newer digest of the base image. Prisma and Nuxt are never downgraded for it, and there is no `apk upgrade` in the Dockerfile.
- **Recording:** an override, or a vulnerability that stays open, gets a row with its package, advisory, parent, reachability in the image, date and way out. `.github/tests/supply-chain.test.mjs` fails when an override has no row.
- **Re-checking:** every Dependabot pull request that updates a parent named below re-checks that parent's rows. When the parent no longer needs the vulnerable version, the override and the row go in that same pull request.

Advisories are the GitHub advisory IDs reported by `npm audit` on 2026-12-18.

| Package | Advisory | Parent | Reachable in the image | Date | Way out |
|---|---|---|---|---|---|
| `effect`: override `>=3.22.1 <4` in `app/package.json` and `app/migrate/package.json` (closed) | GHSA-7589-6fvf-x4pw (high) | `@prisma/config` 7.10.1 pins `effect` 3.20.0 exactly; comes in through `prisma` | yes, before the override: the Prisma CLI in `/opt/migrate` runs `prisma migrate deploy` at every start. In `app/` the CLI is a build tool and not part of the Nitro bundle (inferred; the image scan of the change confirms it) | 2026-12-18 | remove both overrides when a Prisma release no longer pins a vulnerable `effect` |
| `mysql2`: override `>=3.26.7 <4` in `app/package.json` and `app/migrate/package.json` (closed) | GHSA-f763-mv98-7rv9 (high, `npm audit` on 2026-12-25) | `prisma` 7.10.1 pins `mysql2` 3.24.4 exactly; 7.10.1 is the last Prisma 7 release, and the fix through Prisma 8 waits for its migration (issue #143) | no, as far as known: the Prisma CLI in `/opt/migrate` contains it, but Cardkeeper uses only PostgreSQL, so it never opens a MySQL connection (inferred) | 2026-12-25 | remove both overrides with the migration to Prisma 8 (issue #143), or when a Prisma 7 release no longer pins a vulnerable `mysql2` |
| `tar`: override `>=8.0.2 <9` in `app/package.json` (closed) | GHSA-25mm-r35j-6hgm, GHSA-mhqm-9wj8-w7r4, GHSA-jmj2-9c5q-vw73, GHSA-hqgx-p3r3-2cfg, GHSA-gvrf-jx37-rjv5, GHSA-6wwr-g865-f46r, GHSA-4pf9-5fpx-xmr6, GHSA-3wwj-8j6r-q339, GHSA-98v3-7xjr-fg83, GHSA-wpwg-r92p-fjjh, GHSA-rgjp-p5j7-w36x, GHSA-qv2w-fc3h-pm27, GHSA-mpg7-vg3p-wc3m, GHSA-ffhw-4r4q-5cwv, GHSA-7c32-79xj-j3jp, GHSA-72fp-85cc-g945, GHSA-xm6h-2993-3ch9, GHSA-9hmx-4f52-v64x, GHSA-9239-v992-p74f, GHSA-5qxq-cgm8-6j7r, GHSA-343g-5v7x-x325 (high); GHSA-p96f-8xj2-g85p (moderate) | `@mapbox/node-pre-gyp` 2.0.3 asks for `^7.4.0`; comes in through `@vercel/nft` → `nitropack` → `nuxt`. `tar` is fixed only in 8.x | no: only `nuxt build` uses it, to trace files (inferred; the image scan confirms it) | 2026-12-18 | remove when `@mapbox/node-pre-gyp` accepts `tar` 8, or `@vercel/nft` no longer needs it |
| `minimatch` under `readdir-glob`: override `>=11.0.10 <12` in `app/package.json` (closed) | GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 (moderate); GHSA-3924-r96c-gp9w (low) | `readdir-glob` 3.0.0 asks for `^10.2.2` (10.x has no fix); comes in through `archiver` → `nitropack` → `nuxt` | no: build time only | 2026-12-18 | remove when `readdir-glob` accepts `minimatch` 11 |
| `tar` bundled in `npm` 12.2.3 (`tar` 7.5.22), root (accepted) | the 22 advisories of the `tar` row above, plus GHSA-ph3c-p786-j4rp (high) | `npm` 12.2.3, bundled by `@semantic-release/npm` 14.0.1 (release tooling). Overrides don't reach bundled dependencies | no: release tooling, which runs only in the release job on GitHub. There it runs `npm version` in `app/`, without publishing (`npmPublish: false`) and without unpacking foreign archives (inferred) | 2026-12-18 | goes with the first `npm` release that bundles `tar` 8.0.2 or later, through a `build: release-tooling` update |
| `minimatch` bundled in `npm` 12.2.3 (`minimatch` 10.2.5), root (accepted) | GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 (moderate) | as above | no: as above | 2026-12-18 | as above |
| `glob` bundled in `npm` 12.2.3 (`glob` 13.0.6), root (accepted) | GHSA-3g3m-2fjr-6pw4, GHSA-qxr8-q827-836c, GHSA-c6wh-w8c3-cv3g (moderate) | as above | no: as above | 2026-12-18 | as above |

`npm audit` in the root also lists `npm`, `@semantic-release/npm`, `semantic-release`, the `@semantic-release/github` nested in it, `@npmcli/arborist`, `@npmcli/map-workspaces`, `@tufjs/models`, `tuf-js`, `ignore-walk`, `libnpmdiff`, `libnpmexec`, `libnpmfund` and `libnpmpack`. None of them has an advisory of its own: each is listed only because it contains one of the three bundled packages above.

The image scan with Grype on 2026-12-18 also found the packages bundled in the npm of the Node base image (`tar` 7.5.22, `glob` 13.0.6, `minimatch` 10.2.5, the advisories of the rows above). The runtime stage removes npm, npx and corepack, so they are no longer in the image (decision D-31).

### OS packages of the image

The Alpine packages come with the Node base image. They are closed by a newer digest of `node:24-alpine` (a `chore: docker:` pull request of Dependabot), never by `apk upgrade` in the Dockerfile (D-20).

| Package | Advisory | Parent | Reachable in the image | Date | Way out |
|---|---|---|---|---|---|
| `busybox`, `busybox-binsh`, `ssl_client` 1.38.0-r9 (accepted) | CVE-2026-124747 (high, fixed in r12), CVE-2026-38755 (high, r13), CVE-2026-38753 (high, r10), CVE-2025-60876 (medium, r11) | `node:24-alpine@sha256:deb5d667…eba6f`, the current digest on 2026-12-18 | yes: `/bin/sh` runs `docker-entrypoint.sh`, and `wget` the health check | 2026-12-18 | the first docker digest pull request whose image has busybox 1.38.0-r13 or later; check it with an image scan |
