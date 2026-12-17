---
name: challenge
description: Challenge a new or changed requirement before anything is implemented. Checks it against the existing requirements (OpenSpec specs), decisions (ADRs, earlier designs) and the code, finds contradictions, conflicts with decisions, ambiguities, gaps, options and test needs, asks the user the open questions and documents the answers as decisions. Use in phase 2 of the skill `deliver`, or alone when the user wants a requirement checked ("challenge this", "prüfe die Anforderung", "Widersprüche?").
---

# Challenge a requirement

Works on a change directory `openspec/changes/<name>/` with `challenge.md` and `decisions.md` (templates next to this file). Used alone without a change: ask whether to create one with the skill `deliver`; if the user only wants a quick check, run steps 1–3 and report in the chat without writing files.

## 1. Collect the context

Read, do not guess:
- `openspec/config.yaml` (project context and rules) and `CLAUDE.md`;
- the list of specs (`openspec list --specs`) and every spec the requirement touches; search for its nouns and verbs with Grep across `openspec/specs/`;
- the ADR titles in `docs/adr/` and every ADR a touched spec links; the `design.md` files of archived changes in `openspec/changes/archive/` that touch the same area;
- `docs/ARCHITECTURE.md` for the building blocks involved, and the code and tests of those blocks (enough to know what exists, not a full review);
- `decisions.md` of this change from earlier rounds.

## 2. Let the challenger look with a fresh context

Start the subagent `requirements-challenger` of this plugin. Give it: the requirement verbatim, the change directory, the list of spec, ADR, code and test paths from step 1, and from round 2 on the decisions taken so far. It reads only and returns findings in a fixed format. A fresh context is the point: it has not seen how the requirement was discussed.

Check its findings before using them: every finding must cite a file (and line or requirement name). Drop a finding whose source you cannot confirm; do not pass it on as fact.

## 3. Sort the findings

Write them into the findings table of `challenge.md` with an ID (F-01, F-02 …), a type and a severity:

| Type | Meaning |
|---|---|
| `contradiction` | The requirement contradicts an existing requirement (spec, requirement name) |
| `decision-conflict` | It conflicts with an ADR or an earlier decision |
| `ambiguity` | It can be read in more than one way |
| `gap` | A case is not covered: errors, empty states, permissions (owner vs. other users), both languages, existing data and migration, limits, mobile and Safari, configuration off |
| `option` | A different way to reach the goal, often a simpler one, or something the requirement makes possible |
| `risk` | Security, data loss, performance, operations on the Raspberry Pi, cost or privacy (data leaving the network) |
| `test` | What must be tested, or existing tests that the requirement breaks |

Severity: `blocking` when the implementation cannot start without an answer (contradictions and decision conflicts are always blocking), otherwise `non-blocking`.

## 4. Ask

1. Ask the blocking findings first, then the non-blocking ones the user should decide. Use the question tool, at most four questions per call, each self-contained (name the spec or ADR it is about), 2–4 options, your recommendation first and marked as such.
2. For a contradiction or a decision conflict the options are always of this kind: keep the existing requirement or decision and adapt the new one; revise the existing one (it gets modified or superseded); or a narrower variant that satisfies both.
3. Record each answer at once in the Q&A log of `challenge.md` (round, question, answer, date) and set the finding's status to `resolved → D-xx`.

## 5. Document the decisions

For each answer that decides something, add an entry to `decisions.md` (format in the template): what is decided, origin (`user decision` with date, or `derived` with its reasoning), the alternatives that were rejected, and what it affects:
- requirements: spec and requirement name, and whether they are added, modified or removed;
- ADRs and earlier decisions: kept, extended, or revised (then: superseded by which new ADR);
- tests: added, changed, removed.

A decision that revises an earlier one is never silent: the earlier requirement or ADR is listed under "Revised earlier decisions" with the reason, and phase 3 turns it into a `MODIFIED`/`REMOVED` requirement or a superseding ADR.

## 6. Next round or done

- After answers that change the scope, start the next round (step 2 again, with the decisions) and increase `challenge_rounds` in `harness.yaml`. The challenger then checks the decisions against each other and the existing specs, and reports only what is new or still open.
- Done when no `blocking` finding is open. Show the user the decisions as a short list and ask once whether they are complete and correct. Non-blocking findings the user leaves open stay in the table as `open (accepted)`.
