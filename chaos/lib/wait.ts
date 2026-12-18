const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

/**
 * Asks `check` again and again until it returns a value other than `undefined`, or fails after `timeoutMs` with the last
 * error or the description. Polling with a deadline instead of fixed pauses keeps the tests fast and stable.
 */
export async function waitFor<T>(what: string, check: () => Promise<T | undefined>, timeoutMs: number, intervalMs = 500): Promise<T> {
  const deadline = Date.now() + timeoutMs
  let last: unknown
  while (Date.now() < deadline) {
    try {
      const value = await check()
      if (value !== undefined) {
        return value
      }
    }
    catch (error) {
      last = error
    }
    await sleep(intervalMs)
  }
  throw new Error(`Timed out after ${timeoutMs} ms waiting for ${what}${last ? `: ${String(last)}` : ''}`)
}

/** Measures how long a promise takes, in milliseconds. */
export async function timed<T>(run: () => Promise<T>): Promise<{ value: T, ms: number }> {
  const started = Date.now()
  const value = await run()
  return { value, ms: Date.now() - started }
}

export { sleep }
