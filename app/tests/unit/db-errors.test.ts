import { describe, expect, it } from 'vitest'
import { isDatabaseUnavailable } from '../../server/lib/db-errors'

/** The shape Prisma 7 gives an error of the driver adapter: a code, and the adapter error with its kind in `meta`. */
const prismaError = (code: string, cause: Record<string, unknown>, message = 'Database error') =>
  Object.assign(new Error(message), { name: 'PrismaClientKnownRequestError', code, meta: { driverAdapterError: { name: 'DriverAdapterError', cause } } })

const nodeError = (code: string, message = `connect ${code}`) => Object.assign(new Error(message), { code, syscall: 'connect', errno: -1 })

describe('isDatabaseUnavailable', () => {
  it.each([
    ['P1001 (stopped: not reachable)', prismaError('P1001', { kind: 'DatabaseNotReachable', host: 'db', port: 5432 }, 'Can\'t reach database server at db:5432')],
    ['P1008 (socket timeout)', prismaError('P1008', { kind: 'SocketTimeout' })],
    ['P1017 (connection closed)', prismaError('P1017', { kind: 'ConnectionClosed' })],
    ['P2037 (too many connections, 53300)', prismaError('P2037', { kind: 'TooManyConnections', cause: 'sorry, too many clients already' })],
    ['P2039 with 57P01 (restart: admin shutdown)', prismaError('P2039', { kind: 'postgres', originalCode: '57P01', code: '57P01' })],
    ['P2039 with 57P03 (cannot connect now)', prismaError('P2039', { kind: 'postgres', originalCode: '57P03', code: '57P03' })],
    ['P2039 with 57P02 (crash shutdown)', prismaError('P2039', { kind: 'postgres', originalCode: '57P02', code: '57P02' })],
    ['P2010 of a raw query that could not reach the database', prismaError('P2010', { kind: 'DatabaseNotReachable', host: 'db', port: 5432 })],
    ['P2010 of a raw query with 57P01', prismaError('P2010', { kind: 'postgres', originalCode: '57P01' })],
  ])('recognises %s', (_name, error) => {
    expect(isDatabaseUnavailable(error)).toBe(true)
  })

  it.each([
    ['refused', nodeError('ECONNREFUSED')],
    ['unknown host', nodeError('ENOTFOUND')],
    ['DNS not answering (stopped container on a Docker network)', nodeError('EAI_AGAIN', 'getaddrinfo EAI_AGAIN db')],
    ['reset', nodeError('ECONNRESET')],
    ['timed out', nodeError('ETIMEDOUT')],
  ])('recognises the Node error %s', (_name, error) => {
    expect(isDatabaseUnavailable(error)).toBe(true)
  })

  it.each([
    'timeout expired',
    'timeout exceeded when trying to connect',
    'Connection terminated due to connection timeout',
    'Connection terminated unexpectedly',
    'Query read timeout',
  ])('recognises the pg client error "%s", also when Prisma wraps it', (message) => {
    expect(isDatabaseUnavailable(new Error(message))).toBe(true)
    expect(isDatabaseUnavailable(Object.assign(new Error('Invalid `prisma.card.findMany()` invocation'), { name: 'PrismaClientUnknownRequestError', cause: new Error(message) }))).toBe(true)
  })

  it('finds the cause deeper in the chain', () => {
    const error = new Error('outer', { cause: new Error('middle', { cause: nodeError('ECONNREFUSED') }) })
    expect(isDatabaseUnavailable(error)).toBe(true)
  })

  it.each([
    ['a wrong password at runtime (28P01 → P1000)', prismaError('P1000', { kind: 'AuthenticationFailed', user: 'cardkeeper' })],
    ['a unique violation', prismaError('P2002', { kind: 'UniqueConstraintViolation' })],
    ['a missing table', prismaError('P2021', { kind: 'TableDoesNotExist' })],
    ['another PostgreSQL error', prismaError('P2039', { kind: 'postgres', originalCode: '42P01' })],
    ['a plain error', new Error('boom')],
    ['an error that only mentions a timeout', new Error('the card database timeout expired after 10 s, please retry')],
  ])('does not count %s', (_name, error) => {
    expect(isDatabaseUnavailable(error)).toBe(false)
  })

  it('ignores values that are no errors and does not loop on a cyclic cause', () => {
    for (const value of [null, undefined, 'ECONNREFUSED', 42, {}]) {
      expect(isDatabaseUnavailable(value)).toBe(false)
    }
    const cyclic = new Error('a') as Error & { cause?: unknown }
    cyclic.cause = cyclic
    expect(isDatabaseUnavailable(cyclic)).toBe(false)
  })
})
