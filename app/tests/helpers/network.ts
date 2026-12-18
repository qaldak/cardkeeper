import { vi } from 'vitest'

/**
 * How a fake service is reached: normally, not at all (the connection is refused, as `fetch` reports it), or it takes
 * the request and never answers, so only the timeout of the caller ends it (decision D-14 of add-chaos-tests).
 */
export type NetworkMode = 'online' | 'offline' | 'hang'

/** The error `fetch` throws when the connection is refused. */
export function refusedConnection(host = 'service.test'): TypeError {
  const cause = Object.assign(new Error(`connect ECONNREFUSED ${host}:443`), { code: 'ECONNREFUSED', syscall: 'connect', errno: -111 })
  return new TypeError('fetch failed', { cause })
}

/** A request that is never answered: it settles only when the caller's signal aborts it, as `fetch` does. */
export function unanswered(init?: RequestInit): Promise<never> {
  const signal = init?.signal
  if (!signal) {
    // A caller without a timeout would wait forever; fail loudly instead of hanging the test run.
    return Promise.reject(new Error('A request without an abort signal would never end'))
  }
  return new Promise((_, reject) => {
    if (signal.aborted) {
      reject(signal.reason)
      return
    }
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
  })
}

/** Applies the network mode before a fake answers: throws for `offline`, never answers for `hang`. */
export async function reachFake(mode: NetworkMode, init?: RequestInit): Promise<void> {
  if (mode === 'offline') {
    throw refusedConnection()
  }
  if (mode === 'hang') {
    await unanswered(init)
  }
}

/**
 * Records the timeouts the code asks `AbortSignal.timeout` for and lets them fire after a few milliseconds, so a test of
 * an unanswered request checks the real default and still runs fast. Restore with `vi.restoreAllMocks()`.
 */
export function shortTimeouts(afterMs = 20): number[] {
  const requested: number[] = []
  const original = AbortSignal.timeout.bind(AbortSignal)
  vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms: number) => {
    requested.push(ms)
    return original(afterMs)
  })
  return requested
}
