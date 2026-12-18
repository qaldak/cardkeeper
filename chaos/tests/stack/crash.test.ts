import { describe, expect, it } from 'vitest'
import { Browser } from '../../lib/api'
import { APP, compose, containerState, dockerOk, IMAGE } from '../../lib/docker'
import { sleep, waitFor } from '../../lib/wait'

// A hard kill of the app (user instruction 2026-12-17: "harter Container-Kill und prüfen, ob automatisch ein Restart
// erfolgt"; spec operations → Restart after a crash; decisions D-03, D-16 of add-chaos-tests).

/**
 * Kills the node process of the app with SIGKILL, like a crash or the out-of-memory killer. A signal to PID 1 from inside
 * the container is ignored, so a short-lived helper container in the PID namespace of the host sends it to the host PID.
 */
async function killHard(pid: number) {
  await dockerOk(['run', '--rm', '--pid=host', '--user', 'root', '--entrypoint', 'kill', IMAGE, '-9', String(pid)])
}

describe('restart of the app', () => {
  it('starts the app again after its process was killed with kill -9', async () => {
    const before = await containerState(APP)
    expect(before.running).toBe(true)
    await killHard(before.pid)

    const after = await waitFor('the app to run again', async () => {
      const state = await containerState(APP)
      return state.running && state.restartCount > before.restartCount ? state : undefined
    }, 60_000)
    expect(after.restartCount).toBe(before.restartCount + 1)
    await waitFor('/api/health to answer 200', async () => (await new Browser().request('/api/health', { timeoutMs: 5_000 })).status === 200 || undefined, 120_000)
  })

  it.each(['stop', 'kill'])('does not start the app again after docker %s (a manual stop)', async (command) => {
    const before = await containerState(APP)
    await dockerOk([command, APP])
    try {
      await sleep(15_000)
      const after = await containerState(APP)
      expect(after.running).toBe(false)
      expect(after.restartCount).toBe(before.restartCount)
    }
    finally {
      await compose(['up', '-d', '--wait', '--wait-timeout', '180'], { timeoutMs: 300_000 })
    }
  })
})
