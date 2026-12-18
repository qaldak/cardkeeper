# Test plan: limit-chaos-runs-for-dependabot

The project has no test level for workflow conditions (no `act`, no `actionlint`, no workflow tests); D-09 decided to check the rule by hand on real pull requests. The automated part is the parse check of the two YAML files and the spec validation. The manual checks M-1 to M-4 run on the pull request of this change (a pull request runs the workflow of its merge commit, so the new condition applies there); M-5 to M-9 run on the next weekly Dependabot pull requests after the merge (D-09).

## Scenarios

| Spec → requirement → scenario | Level | Test file | Cases | Decisions | Status |
|---|---|---|---|---|---|
| development-release → Chaos tests → Pull request opened | manual | M-1, M-7 | a person's pull request runs; a Dependabot update that is not skipped runs | D-01, D-05 | planned |
| development-release → Chaos tests → Later commit | manual | M-2 | a push to the open pull request starts no chaos run | (unchanged) | passing |
| development-release → Chaos tests → Label | manual | M-3, M-9 | label `chaos` runs; another label gives a skipped run and does not cancel a running one | D-05, D-10 | planned |
| development-release → Chaos tests → Failure does not block | manual | M-4 | the chaos check is not required; a skipped run reports as passed | (ADR 0018) | passing |
| development-release → Chaos tests → Installation next to it | none (unchanged) | `chaos/tests/unit/guard.test.ts`, `make chaos` | the change does not touch the chaos package or its stack; covered by the existing tests | (unchanged) | planned |
| development-release → Chaos runs for dependency updates → Development tooling | manual | M-5 | a `build: npm-dev:` Dependabot pull request: chaos job skipped | D-01, D-08, D-13 | planned |
| development-release → Chaos runs for dependency updates → Release tooling | manual | M-5 | a `build: release-tooling:` Dependabot pull request: chaos job skipped | D-01, D-08 | planned |
| development-release → Chaos runs for dependency updates → GitHub Actions | manual | M-5 | a branch `dependabot/github_actions/…`: chaos job skipped | D-01, D-06 | planned |
| development-release → Chaos runs for dependency updates → Icons and fonts | manual | M-6 | a branch `dependabot/npm_and_yarn/app/iconify-json/…` or `…/fontsource/…` titled `chore: npm:`: chaos job skipped | D-02 | planned |
| development-release → Chaos runs for dependency updates → Runtime update | manual | M-7 | `chore: npm:` (other package), `build: npm-chaos:`, `build: docker:`, `build: compose:`: chaos runs on both architectures | D-01, D-08 (`npm-chaos` not matched by `npm-dev`) | planned |
| development-release → Chaos runs for dependency updates → Prisma | manual | M-8 | a Dependabot branch containing `prisma` runs, also when titled `build: npm-dev:` | D-07 | planned |
| development-release → Chaos runs for dependency updates → Pull request of a person | manual | M-1 | this pull request (author not Dependabot) runs on open although its title/branch are not on the list | D-05 | passing |
| development-release → Chaos runs for dependency updates → Label on a skipped update | manual | M-9 | label `chaos` on a skipped Dependabot pull request runs both architectures | D-05 | planned |

## Existing tests that change

None. No test references `chaos.yml` or `dependabot.yml` (search in `app/tests`, `chaos/`, `Makefile`; the hits are `compose.chaos.yml` only).

## Commands

```sh
python3 -c "import yaml,sys; [yaml.safe_load(open(f)) for f in sys.argv[1:]]" .github/workflows/chaos.yml .github/dependabot.yml
git diff main -- .github/dependabot.yml   # comments only, no setting changed (D-08)
openspec validate limit-chaos-runs-for-dependabot --strict
openspec validate --specs --strict
```

The job condition in `chaos.yml` is compared by eye with `design.md` (Decision 1), and its truth table is checked against the cases below in the review (desk check: every row of M-5 to M-8 with its title, branch and author gives the expected skip or run).

## Manual checks

| Check | Steps | Expected | Done |
|---|---|---|---|
| M-1 Person's pull request | open the pull request of this change | chaos runs on amd64 and arm64 | yes, 2026-12-18 |
| M-2 Later commit | push a further commit to it | no new chaos run | yes, 2026-12-18 (push of 706cf07) |
| M-3 Labels | set label `chaos`; while it runs, set another label | `chaos` starts a run; the other label gives a skipped run, the running one goes on | yes, 2026-12-18 |
| M-4 Not blocking | look at the merge box of the pull request | chaos is not among the required checks; merge possible after the three required checks | yes, 2026-12-18 |
| M-5 Tooling skipped | after the merge, on the next weekly Dependabot pull requests with `build: npm-dev:`, `build: release-tooling:` and a branch `dependabot/github_actions/` | the job "Chaos tests" of each is skipped | partly: `build: release-tooling:` skipped on 2026-12-18 (`dependabot/npm_and_yarn/multi-37794c0b4d` #128, `dependabot/npm_and_yarn/undici-6.29.1`; only skipped runs); `build: npm-dev:` and `dependabot/github_actions/` open |
| M-6 Icons and fonts skipped | the next Dependabot pull request for `@iconify-json/*` or `@fontsource/*` | job skipped | no |
| M-7 Runtime runs | the next Dependabot pull request with `chore: npm:` for another package, and any of `build: npm-chaos:`, `build: docker:`, `build: compose:` | chaos runs on both architectures | partly: `chore: npm:` ran on 2026-12-18 (cross-spawn #126, node-forge #127, fast-uri #129, terser; one successful run each on opening, the runs of the labels Dependabot sets were skipped and did not cancel it); `build: npm-chaos:`, `build: docker:`, `build: compose:` open |
| M-8 Prisma runs | the next Prisma update by Dependabot | chaos runs | no |
| M-9 Label on skipped | set `chaos` on one pull request of M-5 or M-6 | chaos runs on both architectures | no |

Fallback (D-09): a kind that does not come within two weekly runs is checked by closing and reopening an open Dependabot pull request of that kind (the author stays Dependabot, so the rule applies). Dependabot opens no new pull request for a package that already has one open, so the open pull requests #109 to #118 may delay some kinds.

## Exit criteria

- Every scenario row is `passing`.
- Every command above passes.
- M-1 to M-4 are done before the merge. M-5 to M-9 are left open at the merge by decision D-09 and done on the next weekly Dependabot pull requests, before `/opsx:archive` and before ADR 0030 is set to Accepted.

Confirmed by the user as complete on 2026-12-18.
