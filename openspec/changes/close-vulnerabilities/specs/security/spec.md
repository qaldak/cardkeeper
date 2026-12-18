## ADDED Requirements

### Requirement: Known vulnerabilities are closed where possible
The system SHALL close a known vulnerability in its npm dependencies or in the OS packages of the image by an update, by an override with a version range that passes CI, or by a newer base image digest; Prisma and Nuxt SHALL NOT be downgraded for it.
Source: User instruction 2026-12-18; decisions D-01, D-02, D-20, D-31 of close-vulnerabilities | Origin: user requirement

#### Scenario: Transitive package without a fixed parent
- GIVEN a transitive package with a known vulnerability whose parent accepts only vulnerable versions, and a fixed version exists
- WHEN an override with a version range is added
- THEN lint, type check, all tests and both migration runs of the Docker job pass
- AND `npm audit` no longer reports the vulnerability

#### Scenario: Only a downgrade would fix it
- GIVEN `npm audit` offers only a downgrade of Prisma or Nuxt as the fix
- WHEN the vulnerability is handled
- THEN Prisma and Nuxt keep their versions and the vulnerability is recorded

#### Scenario: Package manager of the base image
- GIVEN the npm of the Node base image carries known vulnerabilities in its bundled packages
- WHEN the runtime image is built
- THEN it contains no npm, npx or corepack
- AND the migrations still run at the start of the container

#### Scenario: OS package of the image
- GIVEN an Alpine package of the image has a known vulnerability
- WHEN a newer digest of the base image contains the fix
- THEN the Dockerfile update to that digest closes it, without `apk upgrade` in the Dockerfile

### Requirement: Vulnerabilities that stay open are recorded and re-checked
The system SHALL record every override and every known vulnerability that cannot be closed in `docs/known-vulnerabilities.md` with package, advisory, parent, reachability in the image, date and way out, and SHALL re-check the entries of a parent in each Dependabot pull request that updates it.
Source: User instruction 2026-12-18; decisions D-02, D-11, D-21 of close-vulnerabilities | Origin: user requirement

#### Scenario: Vulnerability without a fix
- GIVEN a known vulnerability that neither an update nor an override can close
- WHEN the change that finds it is merged
- THEN `docs/known-vulnerabilities.md` holds an entry with package, advisory, parent, reachability, date and way out

#### Scenario: Parent fixes it
- GIVEN an entry for a package that comes in through Prisma
- WHEN a Dependabot pull request updates Prisma to a version that no longer needs the vulnerable package version
- THEN the override and the entry are removed in that pull request
