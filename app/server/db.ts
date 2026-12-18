import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from './generated/prisma/client'

export type { PrismaClient }

/**
 * Limits of the database client (decisions D-08 and D-22 of the change add-chaos-tests): a database that does not answer
 * (paused, unreachable) ends a request with 503 instead of letting it hang, while a slow but healthy query, such as a
 * large export on a Raspberry Pi, still has 30 seconds. The pool stays well below `max_connections=30` of PostgreSQL.
 */
export const DB_CONNECT_TIMEOUT_MS = 5_000
export const DB_QUERY_TIMEOUT_MS = 30_000
export const DB_POOL_MAX = 10

export interface DatabaseOptions {
  /** How long opening a connection, or waiting for a free one of the pool, may take. */
  connectTimeoutMs?: number
  /** How long a query may take on the client side. */
  queryTimeoutMs?: number
  poolMax?: number
}

export function createPrisma(connectionString: string, options: DatabaseOptions = {}): PrismaClient {
  // The adapter passes these options to its pg pool and listens to errors of idle connections itself, so a connection
  // that the database drops does not end the process.
  const adapter = new PrismaPg({
    connectionString,
    max: options.poolMax ?? DB_POOL_MAX,
    connectionTimeoutMillis: options.connectTimeoutMs ?? DB_CONNECT_TIMEOUT_MS,
    query_timeout: options.queryTimeoutMs ?? DB_QUERY_TIMEOUT_MS,
  })
  return new PrismaClient({ adapter })
}
