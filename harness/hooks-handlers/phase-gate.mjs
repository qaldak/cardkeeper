#!/usr/bin/env node
// PreToolUse hook of the delivery harness ("phase gate").
//
// While the change that belongs to the current git branch is in a phase before the user's approval
// (intake, challenge, specify, test-plan, approval), edits are only allowed in the paths where
// requirements and decisions are documented. Everything else is blocked with a reason that tells
// Claude what to do instead.
//
// The gate only applies on a branch named in an openspec/changes/*/harness.yaml; other branches and
// repositories without such a file are not affected. On any internal error the gate lets the edit
// pass (fail open), so a broken gate never blocks unrelated work.

import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

const PRE_APPROVAL = new Set(['intake', 'challenge', 'specify', 'test-plan', 'approval'])
const ALLOWED_PREFIXES = ['openspec/', 'docs/adr/']

function readStdin() {
  try {
    return readFileSync(0, 'utf8')
  } catch {
    return ''
  }
}

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
}

// Reads the flat "key: value" lines of a harness.yaml; nested YAML is not needed for the gate.
export function parseState(text) {
  const state = {}
  for (const line of text.split(/\r?\n/)) {
    const match = /^([a-z_]+):\s*(.*?)\s*$/.exec(line)
    if (match) state[match[1]] = match[2].replace(/^["']|["']$/g, '')
  }
  return state
}

export function findChange(root, branch) {
  const changesDir = join(root, 'openspec', 'changes')
  if (!existsSync(changesDir)) return null
  for (const entry of readdirSync(changesDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === 'archive') continue
    const file = join(changesDir, entry.name, 'harness.yaml')
    if (!existsSync(file)) continue
    const state = parseState(readFileSync(file, 'utf8'))
    if (state.branch === branch) return { name: entry.name, ...state }
  }
  return null
}

export function decide({ root, branch, filePath }) {
  const change = findChange(root, branch)
  if (!change || !PRE_APPROVAL.has(change.phase)) return null
  const target = isAbsolute(filePath) ? filePath : resolve(root, filePath)
  const rel = relative(root, target).split(sep).join('/')
  if (rel.startsWith('..')) return null // outside the repository: not the gate's business
  if (ALLOWED_PREFIXES.some((prefix) => rel.startsWith(prefix))) return null
  return (
    `Phase gate: change "${change.name}" on branch "${branch}" is in phase "${change.phase}", ` +
    `before the user's approval of the implementation. Only ${ALLOWED_PREFIXES.join(' and ')} may change now; ` +
    `"${rel}" is blocked. Finish the open phases of the skill harness:deliver (challenge, specify, test plan, ` +
    `approval) and ask the user for approval; it sets "phase: implement" in ` +
    `openspec/changes/${change.name}/harness.yaml.`
  )
}

function main() {
  let input
  try {
    input = JSON.parse(readStdin() || '{}')
  } catch {
    return
  }
  const toolInput = input.tool_input ?? {}
  const filePath = toolInput.file_path ?? toolInput.notebook_path
  if (!filePath) return
  const cwd = input.cwd || process.cwd()
  let root, branch
  try {
    root = git(['rev-parse', '--show-toplevel'], cwd)
    branch = git(['branch', '--show-current'], cwd)
  } catch {
    return
  }
  const reason = decide({ root, branch, filePath })
  if (!reason) return
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: reason,
      },
    }),
  )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main()
  } catch {
    // fail open
  }
}
