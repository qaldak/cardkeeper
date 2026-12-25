// Checks of the supply chain rules that live in the configuration of the repository (change close-vulnerabilities,
// decision D-26; specs security and development-release). Each rule is a function that returns a list of problems; it
// is tested on small negative examples first and then run on the real files. The files are read line by line, so no
// YAML parser is needed. This is a consistency check of the repository, not a vulnerability scan (D-03).
// Run: node --test .github/tests/
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const read = (path) => readFileSync(join(ROOT, path), 'utf8')
const WORKFLOWS = readdirSync(join(ROOT, '.github/workflows')).filter((name) => /\.ya?ml$/.test(name))

// ---------------------------------------------------------------------------------------------------------------
// Rules

/** D-08, D-29: every action from another repository is pinned by a full commit SHA with a version comment. */
export function unpinnedActions(text) {
  const problems = []
  for (const [index, line] of text.split('\n').entries()) {
    const match = line.match(/^\s*(?:-\s+)?uses:\s*(\S+)(.*)$/)
    if (!match) continue
    const [, ref, rest] = match
    if (ref.startsWith('./')) continue
    const pinned = /^[\w.-]+\/[\w.-]+(?:\/[\w./-]+)?@[0-9a-f]{40}$/.test(ref)
    const comment = /^\s+#\s*v\d+(?:\.\d+)*\S*\s*$/.test(rest)
    if (!pinned || !comment) problems.push(`line ${index + 1}: ${line.trim()}`)
  }
  return problems
}

/** D-24: an .npmrc switches install scripts off. */
export function npmrcProblems(text) {
  if (text === undefined) return ['file missing']
  const settings = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('ignore-scripts'))
  return settings.length === 1 && /^ignore-scripts\s*=\s*true$/.test(settings[0]) ? [] : [`ignore-scripts: ${settings.join(', ') || 'not set'}`]
}

/** D-06, D-14, D-18, D-20: the base image of the Dockerfile and the one exception for install scripts. */
export function dockerfileProblems(text) {
  const problems = []
  const lines = text.split('\n')
  const images = lines
    .map((line) => line.match(/^FROM\s+(?:--platform=\S+\s+)?(node:\S+)/i)?.[1])
    .filter(Boolean)
  if (images.length < 2) problems.push(`expected at least two FROM lines with node, found ${images.length}`)
  for (const image of images) {
    if (!/^node:24-alpine@sha256:[0-9a-f]{64}$/.test(image)) problems.push(`not pinned by tag and digest: ${image}`)
  }
  if (new Set(images).size > 1) problems.push(`different base images: ${[...new Set(images)].join(', ')}`)
  if (lines.some((line) => /^ARG\s+NODE_VERSION/.test(line))) problems.push('ARG NODE_VERSION is still there')
  if (lines.some((line) => /apk\s+upgrade/.test(line))) problems.push('apk upgrade in the Dockerfile')

  const exceptions = lines.flatMap((line, index) => (line.includes('--ignore-scripts=false') ? [index] : []))
  const runtime = lines.findIndex((line) => /^FROM\s+\S+\s+AS\s+runtime\b/i.test(line))
  const migrate = lines.findIndex((line, index) => index > runtime && /^WORKDIR\s+\/opt\/migrate\b/.test(line))
  if (exceptions.length !== 1) {
    problems.push(`expected one --ignore-scripts=false, found ${exceptions.length}`)
  } else if (runtime < 0 || migrate < 0 || exceptions[0] < migrate || !/npm ci\b/.test(lines.slice(migrate, exceptions[0] + 1).join('\n'))) {
    problems.push('--ignore-scripts=false is not the npm ci in /opt/migrate of the runtime stage')
  }
  return problems
}

/** D-31: the runtime stage removes npm, npx and corepack after the install of /opt/migrate. */
export function runtimePackageManagerProblems(text) {
  const lines = text.split('\n')
  const runtime = lines.findIndex((line) => /^FROM\s+\S+\s+AS\s+runtime\b/i.test(line))
  if (runtime < 0) return ['no runtime stage']
  const next = lines.findIndex((line, index) => index > runtime && /^FROM\s/i.test(line))
  // One shell command per entry: continuation lines joined, then split at "&&" and ";".
  const commands = lines
    .slice(runtime, next < 0 ? undefined : next)
    .join('\n')
    .replace(/\\\n\s*/g, ' ')
    .split(/&&|;|\n/)
    .map((command) => command.replace(/^\s*RUN\s+/, '').trim())
  const install = commands.findIndex((command) => command.includes('--ignore-scripts=false'))
  const problems = []
  for (const path of ['/usr/local/lib/node_modules/npm', '/usr/local/lib/node_modules/corepack', '/usr/local/bin/npm', '/usr/local/bin/npx', '/usr/local/bin/corepack']) {
    const at = commands.findIndex((command) => command.startsWith('rm -rf ') && command.split(/\s+/).includes(path))
    if (at < 0) problems.push(`runtime stage does not remove ${path}`)
    else if (at < install) problems.push(`${path} is removed before the install of /opt/migrate`)
  }
  return problems
}

/** Splits dependabot.yml into its update entries, keyed by "ecosystem directory". */
export function dependabotEntries(text) {
  const entries = new Map()
  let current
  for (const line of text.split('\n')) {
    const start = line.match(/^ {2}- package-ecosystem:\s*"([^"]+)"/)
    if (start) {
      current = { ecosystem: start[1], lines: [] }
      continue
    }
    if (!current) continue
    current.lines.push(line)
    const directory = line.match(/^ {4}directory:\s*"([^"]+)"/)
    if (directory) entries.set(`${current.ecosystem} ${directory[1]}`, current)
  }
  for (const entry of entries.values()) entry.text = entry.lines.join('\n')
  return entries
}

const value = (entry, key) => entry.text.match(new RegExp(`^\\s+${key}:\\s*"([^"]*)"`, 'm'))?.[1]
const cooldownDays = (entry) => entry.text.match(/^ {4}cooldown:\s*\n\s+default-days:\s*(\d+)/m)?.[1]

/** D-05, D-06, D-19, D-25: prefixes, groups and cooldown of the Dependabot entries. */
export function dependabotProblems(text) {
  const problems = []
  const entries = dependabotEntries(text)
  const expect = (key, check, message) => {
    const entry = entries.get(key)
    if (!entry) problems.push(`entry missing: ${key}`)
    else if (!check(entry)) problems.push(`${key}: ${message}`)
  }
  const prismaGroup = (entry) => /prisma:\s*\n\s+patterns:\s*\n\s+- "prisma"\s*\n\s+- "@prisma\/\*"/.test(entry.text)

  expect('npm /app', (e) => value(e, 'prefix') === 'chore: npm', 'prefix is not "chore: npm"')
  expect('npm /app', (e) => value(e, 'prefix-development') === 'build: npm-dev', 'prefix-development is not "build: npm-dev"')
  expect('npm /app', prismaGroup, 'no Prisma group')
  expect('npm /app/migrate', (e) => value(e, 'prefix') === 'chore: npm', 'prefix is not "chore: npm"')
  expect('npm /app/migrate', prismaGroup, 'no Prisma group')
  expect('npm /chaos', (e) => value(e, 'prefix') === 'build: npm-chaos', 'prefix is not "build: npm-chaos"')
  expect('npm /', (e) => value(e, 'prefix') === 'build: release-tooling', 'prefix is not "build: release-tooling"')
  // Issue #143: Prisma majors wait for the migration to Prisma 8, in both entries.
  const prismaMajorsIgnored = (entry) =>
    ['prisma', '@prisma/\\*'].every((name) =>
      new RegExp(`dependency-name:\\s*"${name}"\\s*\\n\\s+update-types:\\s*\\["version-update:semver-major"\\]`).test(entry.text))
  // Issue #155: minor and patch updates come in groups; Prisma and Vitest stay the first groups of /app.
  const groupNames = (entry) => [...entry.text.matchAll(/^ {6}([\w-]+):\s*$/gm)].map((match) => match[1])
  expect('npm /app', (e) => groupNames(e).join(',') === 'prisma,vitest,runtime,dev', 'groups are not prisma, vitest, runtime, dev')
  for (const [key, group] of [['npm /', 'release-tooling'], ['npm /chaos', 'chaos'], ['github-actions /', 'actions']]) {
    expect(key, (e) => groupNames(e).includes(group), `no group ${group}`)
  }
  expect('npm /app', prismaMajorsIgnored, 'Prisma majors are not ignored')
  expect('npm /app/migrate', prismaMajorsIgnored, 'Prisma majors are not ignored')
  expect('docker /app', (e) => value(e, 'prefix') === 'chore: docker', 'prefix is not "chore: docker"')
  expect('docker /app', (e) => /dependency-name:\s*"node"\s*\n\s+update-types:\s*\["version-update:semver-major"\]/.test(e.text), 'Node majors are not ignored')

  for (const key of ['npm /app', 'npm /app/migrate', 'npm /', 'npm /chaos', 'github-actions /']) {
    expect(key, (e) => cooldownDays(e) === '3', 'no cooldown of 3 days')
  }
  for (const key of ['docker /app', 'docker-compose /']) {
    expect(key, (e) => !/^ {4}cooldown:/m.test(e.text), 'has a cooldown')
  }
  return problems
}

/** Splits a workflow into its steps (from one "- name:" or "- uses:" to the next), with the job they belong to. */
export function workflowSteps(text) {
  const steps = []
  let job
  let current
  for (const line of text.split('\n')) {
    const jobStart = line.match(/^ {2}([\w-]+):\s*$/)
    if (jobStart) {
      job = jobStart[1]
      current = undefined
      continue
    }
    if (/^\s+- (?:name|uses):/.test(line)) {
      current = { job, lines: [] }
      steps.push(current)
    }
    // Comments are left out: they often stand above the step they describe, so they would land in the step before.
    if (!/^\s*#/.test(line)) current?.lines.push(line)
  }
  for (const step of steps) step.text = step.lines.join('\n')
  return steps
}

/** D-07, D-23, F-29: the release token reaches only the semantic-release step. */
export function releaseProblems(text) {
  const problems = []
  const steps = workflowSteps(text)
  for (const step of steps.filter((s) => /uses:\s*actions\/checkout@/.test(s.text))) {
    if (!/^\s+persist-credentials:\s*false\s*$/m.test(step.text)) problems.push(`checkout in job ${step.job} keeps the credentials`)
  }
  for (const step of steps.filter((s) => s.text.includes('RELEASE_TOKEN'))) {
    if (!/run:\s*npx semantic-release/.test(step.text)) problems.push(`RELEASE_TOKEN in step: ${step.lines[0].trim()}`)
  }
  if (/Bootstrap version tag/.test(text)) problems.push('the bootstrap tag step is still there')
  return problems
}

/** D-24: the generation steps run after npm ci and before lint in the job app of tests.yml. */
export function generationProblems(text) {
  const steps = workflowSteps(text).filter((s) => s.job === 'app')
  const at = (pattern) => steps.findIndex((s) => pattern.test(s.text))
  const install = at(/run:\s*npm ci\s*$/m)
  const generate = at(/npx prisma generate/)
  const prepare = at(/npx nuxt prepare/)
  const lint = at(/run:\s*npm run lint/)
  if ([install, generate, prepare, lint].includes(-1)) return ['npm ci, prisma generate, nuxt prepare or lint missing in job app']
  return install < generate && install < prepare && generate < lint && prepare < lint ? [] : ['wrong order of npm ci, generation and lint']
}

/** Every overridden package of a package.json "overrides" object (nested ones too). */
export function overriddenPackages(overrides = {}) {
  const names = []
  for (const [key, entry] of Object.entries(overrides)) {
    if (typeof entry === 'string') {
      if (key !== '.') names.push(key)
    } else {
      if ('.' in entry) names.push(key)
      names.push(...overriddenPackages(entry))
    }
  }
  return names
}

/** D-21: every override has a row in docs/known-vulnerabilities.md (package in the first column). */
export function unrecordedOverrides(packages, record) {
  const recorded = new Set(
    record
      .split('\n')
      .filter((line) => line.startsWith('|'))
      .flatMap((line) => [...(line.split('|')[1] ?? '').matchAll(/`([^`]+)`/g)].map((m) => m[1])),
  )
  return [...new Set(packages)].filter((name) => !recorded.has(name))
}

// ---------------------------------------------------------------------------------------------------------------
// The rules on negative examples

describe('rules on examples', () => {
  it('finds actions that are not pinned', () => {
    const sha = 'a'.repeat(40)
    const text = [
      `      - uses: actions/checkout@${sha} # v7.0.1`,
      '      - uses: actions/checkout@v7',
      `      - uses: actions/checkout@${'a'.repeat(7)} # v7.0.1`,
      `      - uses: actions/checkout@${sha}`,
      `        uses: actions/checkout@${sha}`,
      '        # v7.0.1',
      '    uses: ./.github/workflows/tests.yml',
    ].join('\n')
    assert.deepEqual(
      unpinnedActions(text).map((p) => p.split(':')[0]),
      ['line 2', 'line 3', 'line 4', 'line 5'],
    )
  })

  it('finds a missing or wrong ignore-scripts', () => {
    assert.deepEqual(npmrcProblems('ignore-scripts=true\n'), [])
    assert.equal(npmrcProblems(undefined).length, 1)
    assert.equal(npmrcProblems('ignore-scripts=false\n').length, 1)
    assert.equal(npmrcProblems('fund=false\n').length, 1)
  })

  it('finds a base image without digest, two digests and an apk upgrade', () => {
    const digest = (c) => `sha256:${c.repeat(64)}`
    const good = [
      `FROM node:24-alpine@${digest('a')} AS base`,
      `FROM --platform=$BUILDPLATFORM node:24-alpine@${digest('a')} AS build-base`,
      'FROM base AS runtime',
      'WORKDIR /opt/migrate',
      'RUN npm ci --omit=dev --ignore-scripts=false',
    ].join('\n')
    assert.deepEqual(dockerfileProblems(good), [])
    assert.ok(dockerfileProblems(good.replace(`@${digest('a')} AS base`, ' AS base')).length > 0)
    assert.ok(dockerfileProblems(good.replace(`@${digest('a')} AS build-base`, `@${digest('b')} AS build-base`)).length > 0)
    assert.ok(dockerfileProblems(`${good}\nRUN apk upgrade --no-cache`).length > 0)
    assert.ok(dockerfileProblems(`${good}\nRUN npm install --ignore-scripts=false x`).length > 0)
    assert.ok(dockerfileProblems(good.replace('WORKDIR /opt/migrate\n', '')).length > 0)
  })

  it('finds a runtime stage that keeps npm', () => {
    const good = [
      'FROM base AS runtime',
      'RUN npm ci --ignore-scripts=false \\',
      '    && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \\',
      '        /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack',
    ].join('\n')
    assert.deepEqual(runtimePackageManagerProblems(good), [])
    assert.deepEqual(runtimePackageManagerProblems(good.replace(' /usr/local/bin/npx', '')), ['runtime stage does not remove /usr/local/bin/npx'])
    assert.ok(runtimePackageManagerProblems('FROM base AS dev\nRUN rm -rf /usr/local/bin/npm').length > 0)
  })

  it('finds a missing cooldown and a wrong prefix', () => {
    const text = [
      'updates:',
      '  - package-ecosystem: "npm"',
      '    directory: "/app"',
      '    commit-message:',
      '      prefix: "build: npm"',
      '  - package-ecosystem: "docker"',
      '    directory: "/app"',
      '    cooldown:',
      '      default-days: 3',
    ].join('\n')
    const problems = dependabotProblems(text)
    assert.ok(problems.includes('npm /app: prefix is not "chore: npm"'))
    assert.ok(problems.includes('npm /app: no cooldown of 3 days'))
    assert.ok(problems.includes('docker /app: has a cooldown'))
    assert.ok(problems.includes('entry missing: npm /app/migrate'))
    assert.ok(problems.includes('npm /app: Prisma majors are not ignored'))
  })

  it('finds kept credentials and the token in another step', () => {
    const text = [
      'jobs:',
      '  release:',
      '    steps:',
      '      - name: Checkout',
      '        uses: actions/checkout@x',
      '        with:',
      '          token: ${{ secrets.RELEASE_TOKEN }}',
      '      - name: Install',
      '        run: npm ci',
      '      # A comment that names RELEASE_TOKEN belongs to no step.',
      '        env:',
      '          TOKEN: ${{ secrets.RELEASE_TOKEN }}',
      '      - name: Bootstrap version tag',
      '        run: git push',
    ].join('\n')
    assert.deepEqual(releaseProblems(text), [
      'checkout in job release keeps the credentials',
      'RELEASE_TOKEN in step: - name: Checkout',
      'RELEASE_TOKEN in step: - name: Install',
      'the bootstrap tag step is still there',
    ])
  })

  it('finds lint before the generation steps', () => {
    const text = [
      'jobs:',
      '  app:',
      '    steps:',
      '      - name: Install',
      '        run: npm ci',
      '      - name: Lint',
      '        run: npm run lint',
      '      - name: Generate',
      '        run: npx prisma generate && npx nuxt prepare',
    ].join('\n')
    assert.deepEqual(generationProblems(text), ['wrong order of npm ci, generation and lint'])
  })

  it('finds overrides without a record row', () => {
    const packages = overriddenPackages({ effect: '>=3.22.1 <4', 'readdir-glob': { minimatch: '>=11.0.10 <12' }, nuxt: { '.': '4.7.1' } })
    assert.deepEqual(packages, ['effect', 'minimatch', 'nuxt'])
    const record = '| Package | Advisory |\n|---|---|\n| `effect` | GHSA-x |\n| `minimatch` (under `readdir-glob`) | GHSA-y |\n'
    assert.deepEqual(unrecordedOverrides(packages, record), ['nuxt'])
  })
})

// ---------------------------------------------------------------------------------------------------------------
// The rules on the repository

describe('the repository', () => {
  for (const name of WORKFLOWS) {
    it(`pins every action of another repository by SHA in ${name}`, () => {
      assert.deepEqual(unpinnedActions(read(`.github/workflows/${name}`)), [])
    })
  }

  for (const dir of ['app', 'app/migrate', '.', 'chaos']) {
    it(`switches install scripts off in ${dir}/.npmrc`, () => {
      const path = join(dir, '.npmrc')
      assert.deepEqual(npmrcProblems(existsSync(join(ROOT, path)) ? read(path) : undefined), [])
    })
  }

  it('runs prisma generate and nuxt prepare explicitly in tests.yml', () => {
    assert.deepEqual(generationProblems(read('.github/workflows/tests.yml')), [])
  })

  it('pins the base image of app/Dockerfile by tag and one digest', () => {
    assert.deepEqual(dockerfileProblems(read('app/Dockerfile')), [])
  })

  it('removes npm, npx and corepack from the runtime image', () => {
    assert.deepEqual(runtimePackageManagerProblems(read('app/Dockerfile')), [])
  })

  it('keeps postgres of docker-compose.yml on its tag', () => {
    assert.match(read('docker-compose.yml'), /^\s+image:\s*postgres:16-alpine\s*$/m)
  })

  it('has the Dependabot entries, prefixes and cooldown', () => {
    assert.deepEqual(dependabotProblems(read('.github/dependabot.yml')), [])
  })

  it('releases a patch for chore and nothing for build', () => {
    const rules = JSON.parse(read('.releaserc.json')).plugins.find((p) => p[0] === '@semantic-release/commit-analyzer')[1].releaseRules
    assert.equal(rules.find((r) => r.type === 'chore')?.release, 'patch')
    assert.equal(rules.find((r) => r.type === 'build')?.release, false)
  })

  it('gives the release token only to the semantic-release step', () => {
    assert.deepEqual(releaseProblems(read('.github/workflows/release.yml')), [])
  })

  it('records every override in docs/known-vulnerabilities.md', () => {
    const packages = ['app/package.json', 'app/migrate/package.json', 'package.json'].flatMap((path) =>
      overriddenPackages(JSON.parse(read(path)).overrides),
    )
    assert.deepEqual(unrecordedOverrides(packages, read('docs/known-vulnerabilities.md')), [])
  })
})
