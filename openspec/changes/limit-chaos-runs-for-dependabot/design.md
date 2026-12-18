# Design: limit-chaos-runs-for-dependabot

## Context

`chaos.yml` runs on `pull_request` (opened, reopened, ready_for_review, labeled) and `workflow_dispatch`; the job condition (chaos.yml:23-28) lets the label `chaos` run also on drafts and other events run when the pull request is not a draft. A workflow-level concurrency group (chaos.yml:18) gives events of other labels a group of their own. Dependabot titles its pull requests with the commit-message prefixes of `dependabot.yml` (git log: `chore: npm: …`, `build: npm-dev: …`, `build: release-tooling: …`, `chore: npm: Bump the prisma group …`); branches look like `dependabot/npm_and_yarn/app/iconify-json/lucide-1.2.166`.

## Goals / Non-Goals

**Goals:** skip the chaos run for Dependabot updates of tooling, Actions, icons and fonts (D-01, D-02, D-06); run everything else (fail-safe); keep human pull requests, the label and the manual start unchanged (D-05).

**Non-Goals:** a gating job or script (D-09); changing the required checks (ADR 0018); changing the Dependabot prefixes or the release types (ADR 0015).

## Decisions

1. **Condition in the job `if` (D-01, D-02, D-05, D-06, D-07, D-09).** The third clause of the job condition (events other than `labeled`, not a draft) gets `&& !(<skip>)`, where `<skip>` is
   `github.event.pull_request.user.login == 'dependabot[bot]' && !contains(github.head_ref, 'prisma') && (startsWith(github.event.pull_request.title, 'build: npm-dev:') || startsWith(github.event.pull_request.title, 'build: release-tooling:') || startsWith(github.head_ref, 'dependabot/github_actions/') || startsWith(github.head_ref, 'dependabot/npm_and_yarn/app/iconify-json/') || startsWith(github.head_ref, 'dependabot/npm_and_yarn/app/fontsource/'))`.
   The `labeled` and `workflow_dispatch` clauses stay unchanged, so the label and the manual start always run. The exact prefixes end with a colon, so `build: npm-chaos:` does not match `build: npm-dev:` (D-08); Actions updates are matched by branch, because their title prefix `build:` is shared with other entries. A wrong match of `prisma` only adds a run (fail-safe).
2. **Concurrency unchanged (D-10).** A comment states that a reopened, skipped Dependabot pull request can cancel a running label-started run.
3. **Comments (D-08, D-12).** Each `dependabot.yml` entry whose prefix the rule uses gets a comment; the header of chaos.yml names ADR 0030.
4. **Docs and ADR (D-04, D-12, D-13).** New ADR 0030; ADR 0028 status line notes the partly superseded triggers; README §Tests, `openspec/config.yaml` (ADR 0001–0030), `docs/ARCHITECTURE.md` and the Purpose links of development-release name ADR 0030.

## Risks / Trade-offs

- A `build: npm-dev:` update of a Nuxt module that runs in `nuxt build` (`@nuxt/eslint`) skips chaos; a broken image build is caught by the required Docker job (D-13).
- The rule depends on the prefixes in `dependabot.yml`; a renamed prefix fails safe (the run returns) (D-08).
- The skip path can only be observed on real Dependabot pull requests after the merge (D-09).
