# Tasks

Tests first: the checks of `test-plan.md` are manual (no workflow tests exist, D-09); they are written into the test plan before the change and run on real pull requests.

## 1. Tests first

- [x] 1.1 Write the manual checks into `test-plan.md` (this pull request; the next weekly Dependabot pull requests of each kind; label on a skipped one; close/reopen only as fallback, D-09, D-10)

## 2. Workflow

- [x] 2.1 Add the skip condition to the job `if` of `.github/workflows/chaos.yml` and update its header and concurrency comments (D-01, D-02, D-05 to D-07, D-10); verify the YAML parses and the expression is as in design.md
- [x] 2.2 Add the comments to `.github/dependabot.yml` (D-08); verify the file parses and no setting changed

## 3. Documentation

- [x] 3.1 Write ADR 0030 and set the status line of ADR 0028 (D-04, D-13)
- [x] 3.2 Update README §Tests, `openspec/config.yaml` (ADR range), `docs/ARCHITECTURE.md` and the Purpose links of development-release (D-12)

## 4. Checks

- [x] 4.1 Run `openspec validate limit-chaos-runs-for-dependabot --strict` and `openspec validate --specs --strict`
- [x] 4.2 Do the manual checks of `test-plan.md` on this pull request; record the result; the Dependabot checks follow after the merge (M-1 to M-4 done 2026-12-18; M-5 to M-9 open until the next Dependabot pull requests, D-09)

## Workflow follow-up

- After the merge: watch the next weekly Dependabot pull requests (D-09), then `/opsx:archive` and set ADR 0030 to Accepted.
