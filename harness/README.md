# Delivery harness (Claude Code plugin), v0.1

Takes a new requirement from intake to pull request in fixed phases. The point is the part before the code: the requirement is challenged against what already exists, open questions are asked and answered, decisions and revised earlier decisions are written down, and the tests are worked out. Only after the user's explicit approval does the implementation start. Decision: [ADR 0028](../docs/adr/0028-delivery-harness.md).

## Use

In Claude Code, in this repository:

```text
/harness:deliver <the requirement in your words>
```

The skill keeps its state in `openspec/changes/<name>/harness.yaml`; running `/harness:deliver` again on the change's branch continues where it stopped.

| # | Phase | Result in `openspec/changes/<name>/` |
|---|---|---|
| 1 | intake | `harness.yaml`, requirement verbatim in `challenge.md`, branch |
| 2 | challenge | findings, questions and answers (`challenge.md`), decisions (`decisions.md`) |
| 3 | specify | `proposal.md`, delta specs, `design.md`, `tasks.md`; ADR drafts in `docs/adr/` |
| 4 | test-plan | `test-plan.md`: every scenario mapped to a test, broken tests, commands, manual checks |
| 5 | approval | the user approves; `approved:` is set |
| 6 | implement | tests first, then code |
| 7 | verify | report of the read-only verifier |
| 8 | done | pull request when the user asks |

## Parts

| Part | File | Role |
|---|---|---|
| Skill `deliver` | `skills/deliver/SKILL.md` | Runs the phases and the approval gate |
| Skill `challenge` | `skills/challenge/SKILL.md` | Phase 2; also usable alone (`/harness:challenge`) |
| Skill `test-plan` | `skills/test-plan/SKILL.md` | Phase 4; also usable alone |
| Skill `verify` | `skills/verify/SKILL.md` | Phase 7; also usable alone |
| Agent `requirements-challenger` | `agents/requirements-challenger.md` | Reads specs, ADRs and code with a fresh context; tools Read, Grep, Glob only |
| Agent `verifier` | `agents/verifier.md` | Checks specs, decisions, test plan, tasks and diff; runs the checks; changes nothing |
| Hook "phase gate" | `hooks/hooks.json`, `hooks-handlers/phase-gate.mjs` | Blocks edits outside `openspec/` and `docs/adr/` on the change's branch until the approval |
| Templates | `skills/*/templates/` | `harness.yaml`, `challenge.md`, `decisions.md`, `test-plan.md` |

The harness builds on the project's OpenSpec skills (`openspec-propose`, `openspec-apply-change`, `/opsx:archive`) and on `CLAUDE.md`; the project's rules win on conventions.

## Installation

The repository is its own plugin marketplace (`.claude-plugin/marketplace.json`), and `.claude/settings.json` declares it and enables the plugin for the project. Claude Code asks once to trust the marketplace when the project is opened. By hand:

```sh
claude plugin marketplace add ./ --scope project
claude plugin install harness@cardkeeper --scope project
```

## Tests and checks

```sh
node --test 'harness/**/*.test.mjs'     # phase gate
claude plugin validate harness          # manifest, skills, agents, hooks
```

## Limits of v0.1

- The phase gate guards against implementing by accident, not against a determined agent: edits through the shell (e.g. `sed -i`) are not checked, and the approval in `harness.yaml` is a file the agent could write. The approval rule is in the skill; the record of it is in `harness.yaml` and in the transcript.
- The gate needs `node` and `git` on the path. On any internal error it lets the edit pass (fail open).
- The verifier's tools include Bash so that it can run the checks; it is told not to change files, but Bash is not restricted further.
- No end-to-end tests exist in the project yet ([issue #106](https://github.com/qaldak/cardkeeper/issues/106)); browser flows end up as manual checks in the test plan.
- Tied to this repository: paths (`openspec/`, `docs/adr/`) and conventions come from Cardkeeper. A standard harness for other projects, with tech stack and architecture presets, is a later step.
