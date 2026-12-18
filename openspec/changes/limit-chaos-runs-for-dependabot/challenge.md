# Challenge: limit-chaos-runs-for-dependabot

## Requirement

Given by the user on 2026-12-18, verbatim (command `/harness:deliver`):

> Chaos-Tests bei Dependabot-PRs nur laufen lassen, wenn das Update das Verhalten auf Container-Ebene ändern kann; bei reinem Tooling (Icons, Fonts, ESLint usw.) überspringen. Über das Label "chaos" sollen sie weiterhin manuell startbar sein.

The same command carried the user's answers to two questions asked before the harness started (which Dependabot pull requests skip the chaos run; when to start). They quote, as the user's own input, an assessment the user had obtained elsewhere; verbatim:

> Frage 1: Skip-Liste. Ich würde aber über "3. Type something" eine Präzisierung mitgeben.
>
> [Sicher] Fail-safe heisst: Was nicht ausdrücklich ausgenommen ist, läuft. Das ist die richtige Richtung.
> [Sicher] Eure dependabot.yml trennt die Fälle schon über den Commit-Präfix:
> chore: npm = Laufzeitabhängigkeiten der App
> build: npm-dev = Dev-Abhängigkeiten
> build: release-tooling, build (GitHub Actions), build: docker, build: compose, build: npm-chaos
> Eine Liste über den PR-Titel-Präfix statt über Paketnamen pflegt sich selbst. Neue Dev-Pakete werden automatisch übersprungen, neue Laufzeitpakete laufen automatisch.
> [Geraten] Ausnahme Prisma: Die Gruppe enthält das CLI (dev) und den Client (Laufzeit). Welchen Präfix Dependabot für so eine gemischte Gruppe setzt, weiss ich nicht sicher. Deshalb Prisma ausdrücklich immer laufen lassen.
>
> Vorschlag zum Eintippen:
>
> Skip-Liste, aber über den PR-Titel statt Paketnamen: überspringen bei build: npm-dev, build: release-tooling und GitHub-Actions-Updates (Branch dependabot/github_actions/). Alles andere läuft (chore: npm, build: docker, build: compose, build: npm-chaos). Ausnahme: Branches mit prisma laufen immer.
>
> Frage 2: "After #119 is merged".
>
> [Sicher] #119 archiviert den Change add-chaos-tests und überführt dessen Delta-Specs in die Haupt-Specs, darunter development-release, wo die Anforderung zu den Chaos-Tests steht.
> [Wahrscheinlich] Wer auf #119 aufbaut, bekommt einen gestapelten PR mit dem Archiv-Commit drin und Konfliktgefahr im selben Spec. Erst #119 mergen, dann vom sauberen main abzweigen, ist einfacher und kostet nur ein paar Minuten.

Background: the user had pasted that assessment's first version on 2026-12-18 ("Chaos-Tests bei Dependabot-PRs gezielt statt pauschal") and commented "macht meiner Meinung nach sinn, das einzuschränken". Pull request #119 was merged on 2026-12-18 before this change was branched from `main` (487872d).

## Context read

- Specs: openspec/specs/development-release/spec.md (Chaos tests, Dependency updates, Continuous integration, Requirements challenged before implementation); openspec/config.yaml (500-character limit)
- ADRs and earlier decisions: ADR 0028 (line 27, CI triggers), ADR 0018, ADR 0015, ADR 0029 (line 19, supersede rule); archived add-chaos-tests decisions D-04, D-19, D-23 and challenge.md (F-07 research, round 9)
- Code and tests: .github/workflows/chaos.yml, tests.yml, .github/dependabot.yml; app/package.json; app/Dockerfile:66-69; chaos/tests/stack/*; README.md:221-222; Dependabot commit titles from `git log --author=dependabot` (e.g. "chore: npm: Bump @iconify-json/lucide …", "build: npm-dev: Bump eslint …", "build: release-tooling: …", "chore: npm: Bump the prisma group in /app with 3 updates"); remote branches `dependabot/npm_and_yarn/app/iconify-json/lucide-1.2.166`, `dependabot/npm_and_yarn/semantic-release/git-12.0.0`

## Findings

| ID | Type | Severity | Finding | Source | Status |
|---|---|---|---|---|---|
| F-01 | ambiguity | blocking | The title-prefix rule does not skip icons and fonts, which the requirement names as examples to skip: both are production dependencies and get `chore: npm` (lucide is bumped about weekly). | app/package.json:25-26; .github/dependabot.yml:10; git log (Dependabot titles) | resolved → D-02 |
| F-02 | contradiction | blocking | The spec says every new pull request runs the chaos workflow; skipped Dependabot PRs contradict it. The requirement is near the 500-character limit, so the rule likely needs its own requirement. | development-release → Chaos tests, scenario "Pull request opened" (spec.md:147-153); openspec/config.yaml:38 | resolved → D-03 |
| F-03 | decision-conflict | blocking | This revises the CI triggers of ADR 0028 and D-04 of add-chaos-tests ("Dependabot PRs also trigger it when opened"); ADR 0029 requires a superseding ADR, but ADR 0028 also holds unrelated decisions. | docs/adr/0028…md:27; archive/2026-12-18-add-chaos-tests/decisions.md:46, challenge.md:62; docs/adr/0029…md:19 | resolved → D-04 |
| F-04 | ambiguity | blocking | How a Dependabot PR is recognised: PR author, actor (a person reopening changes it) or title only (would also skip a human PR with such a title); the label path must stay unaffected. | .github/workflows/chaos.yml:25-28 | resolved → D-05 |
| F-05 | gap | non-blocking | Actions updates also edit chaos.yml (checkout, setup-node); when skipped, that edit is not run before main. The required tests.yml runs the same action versions on the same PR. | .github/workflows/chaos.yml:45,48; tests.yml:40,43 | resolved → D-06 |
| F-06 | gap | non-blocking | The Prisma exception is right, but its reason was a guess: the group gets `chore: npm` anyway; the real reason is that the Prisma CLI (a devDependency) ships in the runtime image for the migrations, so an ungrouped `build: npm-dev` Prisma update must run. | app/Dockerfile:66-69; git log ("chore: npm: Bump the prisma group …") | resolved → D-07 |
| F-07 | risk | non-blocking | The skip then depends on the commit-message prefixes in dependabot.yml, which so far only set the release type; `build: npm` would also match `build: npm-chaos`, so exact strings matter. | .github/dependabot.yml:11,50,84; development-release → Dependency updates; ADR 0015 | resolved → D-08 |
| F-08 | test | non-blocking | The rule can only be observed on real pull requests, and Dependabot PRs use it only after the merge (a PR runs its merge commit's workflow); close/reopen of open Dependabot PRs gives a deterministic check. | .github/workflows/chaos.yml:7-9; no workflow tests exist | resolved → D-09 |
| F-09 | risk | non-blocking | A skipped Dependabot run (reopened, ready for review) shares the concurrency group `chaos-<n>-run` and can cancel a chaos run that the label started (workflow-level concurrency applies before the job `if`, inferred). | .github/workflows/chaos.yml:18-19; D-05 | resolved → D-10 |
| F-10 | test | non-blocking | Closing a Dependabot PR may make Dependabot ignore that version or delete its branch (inferred, unverified), so the close/reopen check of D-09 can have side effects; the expected look of a skipped check (one skipped "Chaos tests (${{ matrix.arch }})") is not written down. | decisions.md D-09; challenge.md F-08 | resolved → D-09 (amended) |
| F-11 | risk | non-blocking | The 500-character limit is tight: "Chaos tests" has about 55 characters left, and the new requirement cannot hold all exact prefixes and branches with sources. | openspec/config.yaml:38; spec.md:147-148 | resolved → D-11 |
| F-12 | gap | non-blocking | README, the chaos.yml header, the ADR range in openspec/config.yaml, docs/ARCHITECTURE.md and the Purpose links of the spec describe the old triggers or miss ADR 0030. | README.md:221-222; chaos.yml:4-6; openspec/config.yaml:31; docs/ARCHITECTURE.md:124; spec.md:4 | resolved → D-12 |
| F-13 | risk | non-blocking | `build: npm-dev:` updates are not only lint tooling for the image: the build stage installs devDependencies and `@nuxt/eslint` is a Nuxt module loaded by `nuxt build`; a broken build is caught by the required Docker job of tests.yml. | app/Dockerfile:32,46-49; app/nuxt.config.ts:6; app/package.json:40 | resolved → D-13 |

## Questions and answers

### Round 0 (2026-12-18, before the harness started; in the command `/harness:deliver`)

- **Q:** Which Dependabot pull requests skip the chaos run: a skip list (everything not listed runs) or a run list? When to start?
  **A:** "Frage 1: Skip-Liste" … "Skip-Liste, aber über den PR-Titel statt Paketnamen: überspringen bei build: npm-dev, build: release-tooling und GitHub-Actions-Updates (Branch dependabot/github_actions/). Alles andere läuft (chore: npm, build: docker, build: compose, build: npm-chaos). Ausnahme: Branches mit prisma laufen immer." "Frage 2: After #119 is merged" (done before the branch was created). → D-01

### Round 1 (2026-12-18)

- **Q (F-01):** Icons and fonts get `chore: npm` and would run under the title rule. Options: also skip them by branch scope `dependabot/npm_and_yarn/app/iconify-json/` and `…/app/fontsource/` (recommended); title rule only; move them to devDependencies.
  **A:** Also skip icons/fonts (recommended option). → D-02
- **Q (F-02):** How does the spec change? Options: modify "Chaos tests" and add a requirement of its own for dependency updates (recommended); modify only.
  **A:** Modify + own requirement (recommended option). → D-03
- **Q (F-03):** How is the revision of ADR 0028 / D-04 recorded? Options: new ADR 0030 that supersedes only the CI-trigger point (recommended); supersede ADR 0028 fully; note only.
  **A:** New ADR 0030, partial (recommended option). → D-04
- **Q (F-04):** How is a Dependabot PR recognised? Options: PR author `dependabot[bot]` plus title/branch (recommended); actor; title/branch only.
  **A:** PR author is Dependabot (recommended option). → D-05
- **Q (F-05):** Skip Actions updates although they edit chaos.yml? Options: skip all (recommended); run checkout/setup-node; run all.
  **A:** Skip all Actions updates (recommended option). → D-06
- **Q (F-06):** Keep the Prisma exception with the Dockerfile reason? Options: keep (recommended); drop.
  **A:** Keep, Dockerfile reason (recommended option). → D-07
- **Q (F-07):** Make the coupling to the dependabot.yml prefixes visible? Options: comments and cross-reference (recommended); leave as is.
  **A:** Comments + cross-reference (recommended option). → D-08
- **Q (F-08):** How to test? Options: manual checks on real pull requests after the merge (recommended); a script with unit tests in a gating job; actionlint.
  **A:** Manual checks after merge (recommended option). → D-09

### Round 2 (2026-12-18, challenger checked D-01 to D-09)

- **Q (F-09):** A skipped run on reopen can cancel a label-started chaos run (shared concurrency group). Options: accept and document (recommended); a group of its own for skipped runs.
  **A:** Accept and document (recommended option). → D-10
- **Q (F-10):** Close/reopen of Dependabot PRs may have side effects. Options: watch the next weekly Dependabot PRs, close/reopen only as fallback (recommended); close/reopen as decided; label and manual only.
  **A:** Next weekly PRs (recommended option). → D-09 amended
- **Q (F-11):** Where do the exact prefixes and branches live under the 500-character limit? Options: categories in the requirement, exact strings in scenarios and ADR 0030 (recommended); exact strings in the requirement.
  **A:** Categories in text (recommended option). → D-11
- **F-12** (README, chaos.yml header, ADR range in openspec/config.yaml, ARCHITECTURE.md, Purpose links): not asked; derived from CLAUDE.md ("If a task changes a behaviour that a spec describes, adjust the affected spec in the same pull request"; docs in step). → D-12
- **Q (F-13):** Accept that ESLint-type `build: npm-dev:` updates skip chaos although `@nuxt/eslint` runs in `nuxt build`? Options: accept, note in ADR 0030 (recommended); always run `@nuxt/eslint`.
  **A:** Accept, note in ADR (recommended option). → D-13


Decisions D-01 to D-13 confirmed by the user as complete and correct on 2026-12-18; challenge closed.
