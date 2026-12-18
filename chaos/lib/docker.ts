import { execFile } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/** The only Compose project the chaos tests may touch (decision D-17): never the stack of an installation. */
export const PROJECT = 'cardkeeper-chaos'
export const APP = `${PROJECT}_app`
export const DB = `${PROJECT}_db`
export const IMAGE = 'cardkeeper-chaos:local'
export const NETWORK = `${PROJECT}_default`

const CHAOS_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const REPO_ROOT = resolve(CHAOS_DIR, '..')
export const ENV_FILE = resolve(CHAOS_DIR, 'chaos.env')
const COMPOSE_FILES = [resolve(REPO_ROOT, 'docker-compose.yml'), resolve(CHAOS_DIR, 'compose.chaos.yml')]

/** Variables that docker needs to find its daemon and build; everything else of the shell is left out. */
const KEPT = /^(PATH|HOME|USER|TMPDIR|XDG_RUNTIME_DIR|DOCKER_[A-Z_]+|BUILDKIT_[A-Z_]+|BUILDX_[A-Z_]+)$/

/**
 * The environment docker runs with: without `COMPOSE_FILE`, `COMPOSE_PROJECT_NAME`, `APP_PORT`, `APP_IMAGE` or any other
 * setting of the shell, which Compose would prefer over the env file and so point the tests at an installation.
 */
export function cleanEnv(source: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(source).filter(([name, value]) => KEPT.test(name) && value !== undefined))
}

/** Refuses every project name other than the chaos project. */
export function assertChaosProject(project: string): void {
  if (project !== PROJECT) {
    throw new Error(`The chaos tests only touch the project "${PROJECT}", not "${project}"`)
  }
}

/** The arguments of `docker compose` for the chaos stack: own project, own env file, the chaos overlay. */
export function composeArgs(args: readonly string[], project = PROJECT): string[] {
  assertChaosProject(project)
  return ['compose', '-p', project, '--env-file', ENV_FILE, ...COMPOSE_FILES.flatMap(file => ['-f', file]), ...args]
}

export interface Result {
  code: number
  stdout: string
  stderr: string
}

/** Runs docker with the cleaned environment; resolves with the exit code instead of throwing. */
export function docker(args: readonly string[], options: { env?: NodeJS.ProcessEnv, timeoutMs?: number } = {}): Promise<Result> {
  return new Promise((resolvePromise) => {
    execFile('docker', [...args], { cwd: REPO_ROOT, env: options.env ?? cleanEnv(), timeout: options.timeoutMs ?? 600_000, maxBuffer: 64 * 1024 * 1024 }, (error, stdout, stderr) => {
      const code = error ? (typeof error.code === 'number' ? error.code : 1) : 0
      resolvePromise({ code, stdout: String(stdout), stderr: String(stderr) })
    })
  })
}

/** Like `docker`, but throws with the output when the command fails. */
export async function dockerOk(args: readonly string[], options?: { env?: NodeJS.ProcessEnv, timeoutMs?: number }): Promise<string> {
  const result = await docker(args, options)
  if (result.code !== 0) {
    throw new Error(`docker ${args.join(' ')} failed (${result.code}):\n${result.stderr || result.stdout}`)
  }
  return result.stdout
}

export const compose = (args: readonly string[], options?: { timeoutMs?: number }) => dockerOk(composeArgs(args), options)

export interface ContainerState {
  running: boolean
  status: string
  health: string | null
  restartCount: number
  startedAt: string
  pid: number
}

export async function containerState(container: string): Promise<ContainerState> {
  const format = '{{json .State}}|{{.RestartCount}}'
  const [state, restartCount] = (await dockerOk(['inspect', '-f', format, container])).trim().split('|')
  const parsed = JSON.parse(state!) as { Running: boolean, Status: string, Health?: { Status: string }, StartedAt: string, Pid: number }
  return {
    running: parsed.Running,
    status: parsed.Status,
    health: parsed.Health?.Status ?? null,
    restartCount: Number(restartCount),
    startedAt: parsed.StartedAt,
    pid: parsed.Pid,
  }
}

export async function logs(container: string): Promise<string> {
  const result = await docker(['logs', container])
  return result.stdout + result.stderr
}
