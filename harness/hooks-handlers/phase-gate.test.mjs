// Tests of the phase gate. Run: node --test harness/
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

import { decide, parseState } from './phase-gate.mjs'

const script = fileURLToPath(new URL('./phase-gate.mjs', import.meta.url))

function writeState(root, change, phase, branch = 'feature/demo') {
  const dir = join(root, 'openspec', 'changes', change)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'harness.yaml'), `# comment\nchange: ${change}\nbranch: ${branch}\nphase: ${phase}\n`)
}

describe('parseState', () => {
  it('reads flat key: value lines and ignores comments', () => {
    assert.deepEqual(parseState('# x\nchange: a\nphase: "challenge"\napproved: none\n'), {
      change: 'a',
      phase: 'challenge',
      approved: 'none',
    })
  })
})

describe('decide', () => {
  let root
  before(() => {
    root = mkdtempSync(join(tmpdir(), 'gate-'))
  })
  after(() => rmSync(root, { recursive: true, force: true }))

  it('blocks code before the approval and names the change and phase', () => {
    writeState(root, 'demo', 'challenge')
    const reason = decide({ root, branch: 'feature/demo', filePath: join(root, 'app', 'x.ts') })
    assert.match(reason, /Phase gate: change "demo"/)
    assert.match(reason, /phase "challenge"/)
    assert.match(reason, /"app\/x.ts" is blocked/)
  })

  it('allows the documentation paths before the approval', () => {
    writeState(root, 'demo', 'specify')
    for (const path of ['openspec/changes/demo/decisions.md', 'openspec/specs/a/spec.md', 'docs/adr/0099-x.md']) {
      assert.equal(decide({ root, branch: 'feature/demo', filePath: path }), null, path)
    }
  })

  it('allows everything once the phase is implement or later', () => {
    for (const phase of ['implement', 'verify', 'done']) {
      writeState(root, 'demo', phase)
      assert.equal(decide({ root, branch: 'feature/demo', filePath: 'app/x.ts' }), null, phase)
    }
  })

  it('does not apply on another branch or to an archived change', () => {
    writeState(root, 'demo', 'challenge')
    assert.equal(decide({ root, branch: 'fix/other', filePath: 'app/x.ts' }), null)
    rmSync(join(root, 'openspec', 'changes', 'demo'), { recursive: true })
    writeState(join(root, 'openspec', 'changes', 'archive'), 'old', 'challenge')
    assert.equal(decide({ root, branch: 'feature/demo', filePath: 'app/x.ts' }), null)
  })

  it('ignores files outside the repository', () => {
    writeState(root, 'demo', 'challenge')
    assert.equal(decide({ root, branch: 'feature/demo', filePath: join(tmpdir(), 'elsewhere.txt') }), null)
  })
})

describe('hook process', () => {
  let root
  before(() => {
    root = mkdtempSync(join(tmpdir(), 'gate-git-'))
    execFileSync('git', ['init', '-q', '-b', 'feature/demo'], { cwd: root })
    writeState(root, 'demo', 'test-plan')
  })
  after(() => rmSync(root, { recursive: true, force: true }))

  const run = (input) => execFileSync('node', [script], { input: JSON.stringify(input), encoding: 'utf8' })

  it('answers with a deny decision for a blocked edit', () => {
    const out = JSON.parse(run({ cwd: root, tool_name: 'Edit', tool_input: { file_path: join(root, 'app', 'a.ts') } }))
    assert.equal(out.hookSpecificOutput.hookEventName, 'PreToolUse')
    assert.equal(out.hookSpecificOutput.permissionDecision, 'deny')
  })

  it('stays silent for an allowed edit, bad input or a directory without git', () => {
    assert.equal(run({ cwd: root, tool_name: 'Write', tool_input: { file_path: join(root, 'docs', 'adr', 'x.md') } }), '')
    assert.equal(execFileSync('node', [script], { input: 'not json', encoding: 'utf8' }), '')
    assert.equal(run({ cwd: tmpdir(), tool_name: 'Edit', tool_input: { file_path: '/tmp/x' } }), '')
  })
})
