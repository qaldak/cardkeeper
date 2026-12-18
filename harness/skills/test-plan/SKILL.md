---
name: test-plan
description: Work out the tests a change needs before it is implemented. Maps every scenario of the change's delta specs to a test (level, file, cases), lists existing tests the change breaks or makes obsolete, the checks to run and what can only be checked by hand, and gets the user's confirmation. Use in phase 4 of the skill `deliver`, or alone when the user asks which tests a change needs ("test plan", "welche Tests", "Tests klären").
---

# Test plan

Works on `openspec/changes/<name>/test-plan.md` (template next to this file). Needs the delta specs of the change (`openspec/changes/<name>/specs/`) and its `decisions.md`.

## 1. Learn how this project tests

Read the project's test rules (`CLAUDE.md`, README section on tests, `openspec/config.yaml`), the test configuration (e.g. `vitest.config.*`, CI workflows) and two or three existing tests of the area the change touches. Use the levels that exist; do not plan a level the project does not have without saying so.

## 2. One row per scenario

For every scenario in the delta specs (`ADDED` and `MODIFIED` requirements) add a row to the scenario table:
- **Level:** `unit` for pure logic, `integration` for API and database behaviour, `e2e` for flows in the browser, `manual` only when no automated level can reach it (then the manual steps go to "Manual checks").
- **Test file:** an existing file the test joins, or the new file's path following the project's layout.
- **Cases:** the scenario itself plus its negative and edge cases from the findings (`gap`, `risk`, `test` in `challenge.md`): errors, empty input, limits, permissions (owner and other user), both languages where texts change, existing data.
- **Status:** `planned` (phase 6 sets `written`, then `passing`).

Every decision in `decisions.md` that changes behaviour must be covered by at least one row; name the D-number in the cases.

## 3. Existing tests

Search the tests for the requirements that are `MODIFIED` or `REMOVED` and for the code the tasks will change. List each test that will have to change or go, with the reason (D-number). A test is never changed or removed only to make the suite pass.

## 4. Commands, manual checks, exit criteria

- **Commands:** the exact commands that prove the change (lint, type check, unit, integration, build, spec validation), taken from the project (e.g. `make lint`, `make typecheck`, `make test`, `openspec validate --specs --strict`).
- **Manual checks:** steps for what is not automated, e.g. a browser check on a phone, each with the expected result.
- **Exit criteria:** all rows `passing`, commands green, manual checks done or explicitly left open by the user.

## 5. Confirm

Show the user the table in short form (scenarios per level, changed or removed existing tests, manual checks) and ask with the question tool whether the plan is complete. Add what they name; then the phase ends.
