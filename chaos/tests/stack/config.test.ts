import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanEnv, containerState, docker, dockerOk, ENV_FILE, IMAGE, logs, NETWORK, PROJECT, REPO_ROOT } from '../../lib/docker'
import { waitFor } from '../../lib/wait'

// Missing or broken environment variables (user instruction 2026-12-17: "Fehlende oder kaputte env variablen
// ausprobieren"; spec operations → Check of the configuration at startup; decisions D-05, D-13, D-22, D-24 of
// add-chaos-tests). The image of the chaos stack is started on its own, in the network of the chaos database.

const DATABASE_URL = 'postgresql://cardkeeper:chaos-app-password@db:5432/cardkeeper'
const VALID = {
  DATABASE_URL,
  SESSION_SECRET: 'chaos-session-secret-chaos-session-secret-0000',
  USERS: 'chaos',
  PRICE_REFRESH_AFTER: 'off',
}

const started: string[] = []
let counter = 0

/** Starts the image once with the given environment and the restart policy of docker-compose.yml. */
async function start(env: Record<string, string>): Promise<string> {
  counter += 1
  const name = `${PROJECT}_config_${counter}`
  started.push(name)
  const args = ['run', '-d', '--name', name, '--network', NETWORK, '--restart', 'unless-stopped']
  for (const [key, value] of Object.entries(env)) {
    args.push('-e', `${key}=${value}`)
  }
  await dockerOk([...args, IMAGE])
  return name
}

/** Waits until Docker started the container again at least once, which shows that it ended by itself. */
async function expectRestartLoop(name: string, message: RegExp) {
  await waitFor(`${name} to be started again`, async () => (await containerState(name)).restartCount >= 1 || undefined, 90_000)
  expect(await logs(name)).toMatch(message)
}

afterEach(async () => {
  for (const name of started.splice(0)) {
    await docker(['rm', '-f', name])
  }
})

describe('bad configuration', () => {
  it('ends the start when SESSION_SECRET is too short, naming it, and Docker tries again', async () => {
    await expectRestartLoop(await start({ ...VALID, SESSION_SECRET: 'too-short' }), /SESSION_SECRET/)
  })

  it('ends the start when USERS names nobody', async () => {
    await expectRestartLoop(await start({ ...VALID, USERS: ',' }), /USERS/)
  })

  it('ends the start when the database password is wrong, because the migrations fail', async () => {
    await expectRestartLoop(await start({ ...VALID, DATABASE_URL: DATABASE_URL.replace('chaos-app-password', 'wrong-password') }), /P1000|[Aa]uthentication failed/)
  })

  it('starts with SKIP_MIGRATIONS=1 and a wrong password, and answers 500 (a configuration error, not an outage)', async () => {
    const name = await start({ ...VALID, SKIP_MIGRATIONS: '1', DATABASE_URL: DATABASE_URL.replace('chaos-app-password', 'wrong-password') })
    const status = await waitFor(`${name} to answer`, async () => {
      const result = await docker(['exec', name, 'node', '-e', 'fetch("http://127.0.0.1:3000/api/health").then(r => console.log(r.status))'])
      return result.code === 0 && /^\d{3}/.test(result.stdout.trim()) ? Number(result.stdout.trim()) : undefined
    }, 90_000, 1_000)
    expect(status).toBe(500)
    expect((await containerState(name)).restartCount).toBe(0)
  })

  it('is refused by Compose before anything starts when SESSION_SECRET is missing', async () => {
    const envFile = join(tmpdir(), `cardkeeper-chaos-${process.pid}.env`)
    writeFileSync(envFile, readFileSync(ENV_FILE, 'utf8').split('\n').filter(line => !line.startsWith('SESSION_SECRET=')).join('\n'))
    try {
      const result = await docker(['compose', '-p', PROJECT, '--env-file', envFile, '-f', join(REPO_ROOT, 'docker-compose.yml'), 'config', '--quiet'], { env: cleanEnv() })
      expect(result.code).not.toBe(0)
      expect(result.stderr).toMatch(/SESSION_SECRET/)
    }
    finally {
      rmSync(envFile, { force: true })
    }
  })
})
