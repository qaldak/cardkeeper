/**
 * How the interface reads a failed call (decisions D-02, D-10, D-14 and D-18 of the change add-chaos-tests): only a 401
 * ends the session; a database outage (503) or a call without any answer leaves the user signed in and shows a text
 * of its own. Pure functions, so the rule is the same in `useAuth`, the auth-watch plugin, `useApiError` and the error
 * page, and can be unit tested.
 */

interface FailedCall {
  name?: unknown
  statusCode?: unknown
  status?: unknown
  response?: { status?: unknown }
  data?: unknown
}

/** The HTTP status of a failed call, if it got an answer. */
function statusFrom(error: unknown): number | undefined {
  const failed = (error ?? {}) as FailedCall
  for (const value of [failed.statusCode, failed.status, failed.response?.status]) {
    if (typeof value === 'number') {
      return value
    }
  }
  return undefined
}

/** Only a 401 ("not signed in") ends the session in the browser. */
export function signsOut(status: number | undefined): boolean {
  return status === 401
}

/** A call of `$fetch` that got no answer at all: the app or the network is down. */
export function isNoAnswer(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as FailedCall).name === 'FetchError' && statusFrom(error) === undefined
}

function asObject(value: unknown): Record<string, unknown> | undefined {
  if (typeof value === 'string') {
    try {
      return asObject(JSON.parse(value))
    }
    catch {
      return undefined
    }
  }
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : undefined
}

/**
 * The stable error code: of an API answer (`$fetch` error, the body is `{ data: { code } }`), or of a page error that
 * carries it directly (`createError({ data: { code } })`; the data of an error that came from the server may be JSON text).
 */
export function errorCode(error: unknown): string | undefined {
  const data = asObject((error as FailedCall | undefined)?.data)
  const code = asObject(data?.data)?.code ?? data?.code
  return typeof code === 'string' ? code : undefined
}

/** The key of the text to show for a failed call; `exists` tells whether a key has a text. */
export function errorKey(error: unknown, exists: (key: string) => boolean): string {
  if (isNoAnswer(error)) {
    return 'errors.no_connection'
  }
  const code = errorCode(error)
  return code && exists(`errors.${code}`) ? `errors.${code}` : 'errors.unknown'
}

/** What a page error needs to show the right text: the status and the code (`no_connection` for a call without answer). */
export function pageError(error: unknown): { statusCode: number, data: { code: string } } {
  if (isNoAnswer(error)) {
    return { statusCode: 503, data: { code: 'no_connection' } }
  }
  return { statusCode: statusFrom(error) ?? 500, data: { code: errorCode(error) ?? 'unknown' } }
}
