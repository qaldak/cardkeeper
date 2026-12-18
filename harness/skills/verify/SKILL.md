---
name: verify
description: Verify an implemented change independently before it goes to review. Runs the read-only subagent `verifier` against the change's delta specs, decisions, test plan and diff, and works through its findings. Use in phase 7 of the skill `deliver`, or when the user asks to verify a change ("verify", "prüfe die Umsetzung", "ist alles umgesetzt?").
---

# Verify a change

## 1. Run the verifier

Start the subagent `verifier` of this plugin with:
- the change directory `openspec/changes/<name>/`;
- the base for the diff (the merge base with the default branch, e.g. `git merge-base HEAD origin/main`);
- the commands from the "Commands" section of `test-plan.md`.

It changes nothing. It returns a report with one line per check and findings with file and line.

## 2. Work through the report

- A finding without a file and line or without a concrete observation counts as no verification: run the verifier again with the check it skipped named explicitly.
- `blocking` findings: fix them (back in phase 6: test first where a behaviour is missing), then run the verifier again. A fix that would change a decision goes back to the user (skill `challenge`, step 4).
- `non-blocking` findings: fix the clear ones; list the others for the user.
- Do not argue a finding away. If you think it is wrong, show the evidence to the user and let them decide.

## 3. Record

When the report has no blocking finding: set `verified: <today>` in `harness.yaml`, mark the scenario rows `passing` in `test-plan.md`, and give the user the report's summary, including what the verifier could not check (e.g. manual checks, browsers it has no access to).
