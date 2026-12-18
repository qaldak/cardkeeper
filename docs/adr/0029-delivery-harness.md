# ADR 0029: Delivery harness: challenge requirements before implementing, as a Claude Code plugin in the repository

- **Status:** Accepted
- **Date:** 2026-12-17
- **Origin:** User requirement (User instruction 2026-12-17: enter requirements in a local CLI such as Claude Code; the AI challenges them against the existing requirements, finds contradictions, options and unclear points and asks questions; the needed tests are clarified; all of this before the implementation; decisions are documented; earlier decisions that the new requirement affects or conflicts with are shown, revised and documented; only then the implementation; skills and plugins as a v1, CLI only for now; later possibly a UI, a standard harness for new projects and presets for tech stack and architecture). The split into phases, the file names and the phase gate are proposals of the assistant.
- **Specs:** [`development-release`](../../openspec/specs/development-release/spec.md)
- **Issue:** [#106](https://github.com/qaldak/cardkeeper/issues/106) (earlier, parked proposal of a delivery skill with a read-only verifier)

## Context

New functions go through OpenSpec (`/opsx:propose` → `/opsx:apply` → `/opsx:archive`, `CLAUDE.md`). OpenSpec writes proposal, delta specs, design and tasks, but nothing in the flow makes sure that a requirement is checked against the existing specs and ADRs before the artifacts are written, that open questions are asked, that a revised earlier decision is recorded as such, or that the tests are settled before the code. Whether that happened depended on the conversation.

Claude Code can load plugins (skills, subagents, hooks) from a marketplace; a repository can be its own marketplace (`.claude-plugin/marketplace.json`) and declare it in `.claude/settings.json` (checked with Claude Code 2.1.351 on 2026-12-17: `claude plugin validate`, installation at project scope). Skills of a plugin have a namespace (`harness:deliver`), so a project can add skills next to them but not replace them silently.

## Decision

- A Claude Code plugin `harness` (v0.1) lives in `harness/` of this repository; the repository is its marketplace `cardkeeper`, declared from GitHub (`qaldak/cardkeeper`) and enabled in `.claude/settings.json`.
- `/harness:deliver` runs fixed phases: intake → challenge → specify → test plan → approval → implement → verify → done. The state is in `openspec/changes/<name>/harness.yaml`; the record is in `challenge.md` (requirement verbatim, findings, questions and answers), `decisions.md` (decisions with origin, rejected alternatives, what they affect, revised earlier decisions) and `test-plan.md` (every scenario mapped to a test, existing tests that change, commands, manual checks), next to the OpenSpec artifacts of the change.
- A revised earlier decision is never silent: a changed requirement becomes a `MODIFIED`/`REMOVED` requirement in the delta spec, a revised ADR is superseded by a new ADR.
- The subagent `requirements-challenger` reads specs, ADRs, archived designs, code and tests with a fresh context and only the tools Read, Grep and Glob; every finding cites its source.
- The implementation starts only after the user's explicit approval (phase 5). A `PreToolUse` hook (phase gate) blocks edits outside `openspec/` and `docs/adr/` on the change's branch while the phase is before the approval.
- The subagent `verifier` checks specs, decisions, test plan, tasks and diff after the implementation, runs the checks and reports with file and line; it does not fix.
- The harness builds on the existing OpenSpec skills for the artifacts instead of replacing them.

## Considered alternatives

- **Skills and agents directly in `.claude/skills/` and `.claude/agents/`:** loads without a marketplace, but cannot be versioned and taken into other projects as one unit, and a project could overwrite a skill of the same name. Kept as the fallback if the plugin does not load in an environment.
- **A custom OpenSpec schema with extra artifacts (challenge, decisions, test plan):** would make the files part of `openspec status`, but ties the harness to OpenSpec's schema format and gives no gate before the implementation. Possible later.
- **GitHub Copilot custom agents (`.github/agents/`):** need a Copilot subscription and a second agent ecosystem next to Claude Code (issue #106).
- **Only the OpenSpec flow as before:** the challenge and the test plan stay dependent on the conversation.

## Consequences

- A new function takes longer before the first line of code; in return, contradictions and revised decisions are written down before they are built.
- Each change directory holds four more files (`harness.yaml`, `challenge.md`, `decisions.md`, `test-plan.md`); they are archived with the change.
- The phase gate guards against implementing by accident, not against a determined agent: shell edits are not checked, and the approval is a value in a file. It needs `node` and `git` and lets edits pass on an internal error.
- The marketplace is read from GitHub (default branch), so changes to the harness take effect for the project after their merge; while working on the harness, Claude Code is started with `--plugin-dir ./harness`.
- Not checked: whether the plugin loads in Claude Code cloud sessions the same way as locally.
- Later steps named by the user, not part of v0.1: an interface, a standard harness for new projects (its own repository, the project adds to it), presets for tech stack and architecture.

## Sources

- User instruction 2026-12-17 (requirement of the harness, v1 in the CLI, later steps)
- Issue #106 (parked proposal of 2026-12-16)
- `claude plugin validate`, `claude plugin marketplace add`, `claude plugin install` (Claude Code 2.1.351, 2026-12-17)
- `harness/` (plugin), `.claude-plugin/marketplace.json`, `.claude/settings.json`
