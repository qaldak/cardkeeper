/**
 * Recognises an error that means "the database is not reachable" (stopped, paused, restarting, no free connection), as
 * opposed to an error of the request or a configuration error such as a wrong password (decisions D-09 and D-22 of the
 * change add-chaos-tests). Such an error is answered with 503 `database_unavailable`.
 *
 * Where the codes come from (Prisma 7 with @prisma/adapter-pg, checked against their sources):
 * - The adapter maps socket and PostgreSQL errors to a kind (`DatabaseNotReachable`, `ConnectionClosed`, ...) and Prisma
 *   turns that into a code (P1001, P1017, ...), keeping the adapter error in `meta.driverAdapterError`. Raw queries carry
 *   P2010 and other PostgreSQL codes P2039, with the original code in the adapter error.
 * - Errors the adapter does not know are passed on unchanged: a DNS failure other than "not found" (`EAI_AGAIN`, the
 *   name of a stopped container on a Docker network), and the timeouts of pg and pg-pool, which have a message only.
 */

/** Prisma codes of a database that cannot be reached (P2037: too many connections, PostgreSQL 53300). */
const PRISMA_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2037'])

/** Kinds of the driver adapter error that mean the same. */
const ADAPTER_KINDS = new Set(['DatabaseNotReachable', 'ConnectionClosed', 'SocketTimeout', 'TooManyConnections'])

/** PostgreSQL codes (shutdown by the administrator or a crash, starting up, too many connections) and Node socket codes. */
const ERROR_CODES = new Set(['57P01', '57P02', '57P03', '53300', 'ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ECONNRESET', 'ETIMEDOUT'])

/** The messages of the pg client and pool that have no code: connect timeout, pool wait, lost connection, query timeout. */
const PG_MESSAGES = new Set([
  'timeout expired',
  'timeout exceeded when trying to connect',
  'Connection terminated due to connection timeout',
  'Connection terminated unexpectedly',
  'Query read timeout',
])

const MAX_DEPTH = 8

interface Inspectable {
  code?: unknown
  message?: unknown
  kind?: unknown
  originalCode?: unknown
  cause?: unknown
  meta?: { driverAdapterError?: unknown }
}

function matches(value: Inspectable): boolean {
  return (typeof value.code === 'string' && (PRISMA_CODES.has(value.code) || ERROR_CODES.has(value.code)))
    || (typeof value.kind === 'string' && ADAPTER_KINDS.has(value.kind))
    || (typeof value.originalCode === 'string' && ERROR_CODES.has(value.originalCode))
    || (typeof value.message === 'string' && PG_MESSAGES.has(value.message))
}

export function isDatabaseUnavailable(error: unknown): boolean {
  const seen = new Set<unknown>()
  const queue: { value: unknown, depth: number }[] = [{ value: error, depth: 0 }]
  while (queue.length > 0) {
    const { value, depth } = queue.shift()!
    if (typeof value !== 'object' || value === null || seen.has(value) || depth > MAX_DEPTH) {
      continue
    }
    seen.add(value)
    const inspectable = value as Inspectable
    if (matches(inspectable)) {
      return true
    }
    queue.push({ value: inspectable.cause, depth: depth + 1 }, { value: inspectable.meta?.driverAdapterError, depth: depth + 1 })
  }
  return false
}
