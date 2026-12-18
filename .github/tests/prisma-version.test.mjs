// Tests of the Prisma version check of the runtime image (spec development-release → Migration tooling from its own
// lockfile; decisions D-17, D-27 of close-vulnerabilities). Run: node --test .github/tests/
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

import { checkVersions } from '../../app/migrate/check-version.mjs'

const script = fileURLToPath(new URL('../../app/migrate/check-version.mjs', import.meta.url))

const lock = (version) => ({
  lockfileVersion: 3,
  packages: {
    '': { dependencies: { prisma: version } },
    ...(version ? { 'node_modules/prisma': { version } } : {}),
  },
})
const pkg = (version) => ({ dependencies: version ? { '@prisma/client': version } : {} })

describe('checkVersions', () => {
  it('accepts equal versions', () => {
    assert.deepEqual(checkVersions(lock('7.10.1'), pkg('7.10.1')), { ok: true, version: '7.10.1' })
  })

  it('rejects different versions and names both', () => {
    const result = checkVersions(lock('7.10.2'), pkg('7.10.1'))
    assert.equal(result.ok, false)
    assert.match(result.message, /7\.10\.2/)
    assert.match(result.message, /7\.10\.1/)
  })

  it('rejects a lockfile without prisma', () => {
    const result = checkVersions(lock(undefined), pkg('7.10.1'))
    assert.equal(result.ok, false)
    assert.match(result.message, /prisma/)
  })

  it('rejects a package file without @prisma/client', () => {
    const result = checkVersions(lock('7.10.1'), pkg(undefined))
    assert.equal(result.ok, false)
    assert.match(result.message, /@prisma\/client/)
  })
})

describe('check-version.mjs on the command line', () => {
  let dir
  before(() => {
    dir = mkdtempSync(join(tmpdir(), 'prisma-version-'))
  })
  after(() => rmSync(dir, { recursive: true, force: true }))

  function run(lockVersion, clientVersion) {
    const lockFile = join(dir, 'package-lock.json')
    const pkgFile = join(dir, 'package.json')
    writeFileSync(lockFile, JSON.stringify(lock(lockVersion)))
    writeFileSync(pkgFile, JSON.stringify(pkg(clientVersion)))
    try {
      const stdout = execFileSync(process.execPath, [script, lockFile, pkgFile], { encoding: 'utf8', stdio: 'pipe' })
      return { status: 0, output: stdout }
    } catch (error) {
      return { status: error.status, output: `${error.stdout}${error.stderr}` }
    }
  }

  it('exits 0 when the versions are equal', () => {
    assert.equal(run('7.10.1', '7.10.1').status, 0)
  })

  it('exits non-zero and names both versions when they differ', () => {
    const { status, output } = run('7.10.2', '7.10.1')
    assert.notEqual(status, 0)
    assert.match(output, /7\.10\.2/)
    assert.match(output, /7\.10\.1/)
  })
})

describe('the files of the repository', () => {
  it('have the same Prisma version in app/migrate/ and app/', () => {
    const output = execFileSync(
      process.execPath,
      [script, fileURLToPath(new URL('../../app/migrate/package-lock.json', import.meta.url)), fileURLToPath(new URL('../../app/package.json', import.meta.url))],
      { encoding: 'utf8' },
    )
    assert.match(output, /\d+\.\d+\.\d+/)
  })
})
