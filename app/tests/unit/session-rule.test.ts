import { describe, expect, it } from 'vitest'
import { errorKey, isNoAnswer, signsOut } from '../../shared/utils/session'

/** The error `$fetch` (ofetch) throws: with a response it carries the status and the body, without one only the cause. */
const fetchError = (status?: number, body?: unknown) => Object.assign(new Error(status ? `[GET] "/api/cards": ${status}` : '[GET] "/api/cards": <no response> fetch failed'), {
  name: 'FetchError',
  statusCode: status,
  status,
  response: status ? { status } : undefined,
  data: body,
  cause: status ? undefined : new TypeError('fetch failed'),
})

const known = (key: string) => ['errors.database_unavailable', 'errors.card_not_found', 'errors.no_connection', 'errors.unknown'].includes(key)

describe('signsOut', () => {
  it('signs out only on a 401', () => {
    expect(signsOut(401)).toBe(true)
    for (const status of [undefined, 400, 403, 404, 500, 502, 503]) {
      expect(signsOut(status)).toBe(false)
    }
  })
})

describe('isNoAnswer', () => {
  it('is true for a call that got no answer at all', () => {
    expect(isNoAnswer(fetchError())).toBe(true)
  })

  it('is false for an answer with an error status and for other errors', () => {
    expect(isNoAnswer(fetchError(503, { data: { code: 'database_unavailable' } }))).toBe(false)
    expect(isNoAnswer(fetchError(500))).toBe(false)
    expect(isNoAnswer(new TypeError('x is not a function'))).toBe(false)
    expect(isNoAnswer(null)).toBe(false)
  })
})

describe('errorKey', () => {
  it('uses the code of an API answer when there is a text for it', () => {
    expect(errorKey(fetchError(503, { data: { code: 'database_unavailable' } }), known)).toBe('errors.database_unavailable')
  })

  it('uses the code of a page error (Nuxt error with `data.code`)', () => {
    expect(errorKey({ statusCode: 503, data: { code: 'database_unavailable' } }, known)).toBe('errors.database_unavailable')
  })

  it('shows the no-connection text when the app did not answer', () => {
    expect(errorKey(fetchError(), known)).toBe('errors.no_connection')
  })

  it('falls back to the general text for an unknown or missing code', () => {
    expect(errorKey(fetchError(500, { data: { code: 'something_new' } }), known)).toBe('errors.unknown')
    expect(errorKey(fetchError(500, {}), known)).toBe('errors.unknown')
    expect(errorKey(new Error('boom'), known)).toBe('errors.unknown')
    expect(errorKey(undefined, known)).toBe('errors.unknown')
  })
})
