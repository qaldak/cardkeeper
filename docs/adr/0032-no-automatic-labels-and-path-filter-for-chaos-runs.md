# ADR 0032: No automatic labels, and a path filter for chaos runs

- **Status:** Accepted
- **Date:** 2026-12-25
- **Origin:** User requirement (user instruction 2026-12-25: avoid the unnecessary Actions runs; agreed to switch off the automatic labels of Dependabot and semantic-release, keep the label `chaos` and add a path filter; issue #141).
- **Specs:** [`development-release`](../../openspec/specs/development-release/spec.md)
- **Amends:** [ADR 0028](0028-chaos-tests-and-database-outage.md) (the CI trigger of the chaos tests) and [ADR 0030](0030-chaos-runs-for-dependabot-updates.md) (its consequence "skipped chaos run"). Both stay valid otherwise.

## Context

`chaos.yml` starts on `pull_request` with the types opened, reopened, ready for review and labeled (ADR 0028). GitHub cannot filter the `labeled` trigger by the name of the label, so every label creates a run; the job `if` then skips every label except `chaos`.

The Actions runs of the 30 days before 2026-12-25 (about 420 runs, GitHub API) contained 134 skipped chaos runs, the largest share of all runs. Their sources (issue events of the pull requests):

- Dependabot adds its default labels `dependencies` and `javascript` to every pull request it opens (on #139 twice each), which gives 4 to 5 skipped runs per Dependabot pull request.
- semantic-release (`@semantic-release/github`) adds the label `released` to every pull request in a release, which gives one more skipped run after the merge.

The labels are not used anywhere else in the repository (workflows, specs, ADRs). Pull requests that change only docs, specs or the delivery harness also start the chaos tests, although they change nothing the chaos stack is built from.

## Decision

- **No automatic labels:** every update entry of `.github/dependabot.yml` sets `labels: []` (disables the default labels as well), and `@semantic-release/github` gets `releasedLabels: false` in `.releaserc.json`. The success comment of semantic-release on released pull requests and issues stays.
- **The label `chaos` stays** the manual start of the chaos tests, as in ADR 0028 and ADR 0030; `workflow_dispatch` stays as well.
- **Path filter:** the `pull_request` trigger of `chaos.yml` gets `paths`: `app/**` without `app/tests/**`, `chaos/**`, `docker-compose.yml`, `Makefile` and `.github/workflows/chaos.yml`. These are the files the chaos stack is built and run from (`make chaos`, `chaos/compose.chaos.yml` on top of `docker-compose.yml`, the image from `app/`, the texts of the error page from `app/i18n/`).
- The skip list of ADR 0030 and the job `if` stay unchanged.

## Considered alternatives

- **A path filter alone:** rejected. GitHub also applies `paths` to `labeled` events, against the whole diff of the pull request; Dependabot pull requests change files under `app/`, so each label would still create a skipped run.
- **Removing the `labeled` trigger and starting the chaos tests only by hand:** rejected, it removes the label `chaos` as the manual start that ADR 0030 relies on for skipped Dependabot updates, and a manual run does not belong to the pull request.
- **A comment command such as `/chaos`:** rejected, `issue_comment` starts a run for every comment, which moves the problem instead of solving it.

## Consequences

- Dependabot pull requests and released pull requests carry no labels; filtering Dependabot pull requests in GitHub works by author (`author:app/dependabot`) instead of the label `dependencies`.
- A pull request that changes only docs, specs, `harness/`, `README.md` or the unit and integration tests of `app/` gets no chaos run; adding the label `chaos` to it does not start one either, because the path filter applies to the label event too. `workflow_dispatch` on its branch still does.
- A new file outside the paths that the chaos stack starts to use (for example a further Compose file) has to be added to the filter, otherwise its changes run no chaos tests.

## Sources

- User instruction 2026-12-25 (issue #141)
- GitHub API: Actions runs and issue events of the pull requests #137 to #140 (2026-12-25)
- `.github/workflows/chaos.yml`, `.github/dependabot.yml`, `.releaserc.json`, `Makefile`, `chaos/compose.chaos.yml`, `chaos/tests/stack/db-outage.test.ts`
- Dependabot options reference (`labels: [ ]` disables all labels, including the default labels); README of `@semantic-release/github` 13 (`releasedLabels`: "Set to `false` to not add any label")
