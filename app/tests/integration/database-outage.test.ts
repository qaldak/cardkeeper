import { createServer, type AddressInfo, type Server, type Socket } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createPrisma, DB_CONNECT_TIMEOUT_MS, DB_POOL_MAX, DB_QUERY_TIMEOUT_MS, type PrismaClient } from '../../server/db'
import { toErrorResponse } from '../../server/lib/api-errors'
import { isDatabaseUnavailable } from '../../server/lib/db-errors'
import { checkDatabase, HEALTH_TIMEOUT_MS } from '../../server/lib/health'
import { TEST_DATABASE_URL } from './helpers'

// The behaviour on a database outage against the real driver (decisions D-08, D-09, D-21, D-22 of add-chaos-tests). These
// tests fail when an update of Prisma or pg changes the shape of its connection errors. Most of them need no database.

const failure = (promise: Promise<unknown>) => promise.then(() => { throw new Error('expected the call to fail') }, (error: unknown) => error)

/** A server that accepts connections and never answers, like a paused PostgreSQL. */
async function silentServer(): Promise<{ url: string, close: () => Promise<void> }> {
  const sockets: Socket[] = []
  const server: Server = createServer(socket => sockets.push(socket))
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  return {
    url: `postgresql://chaos:secret@127.0.0.1:${port}/cardkeeper`,
    close: () => new Promise((resolve) => {
      sockets.forEach(socket => socket.destroy())
      server.close(() => resolve())
    }),
  }
}

describe('database client settings', () => {
  it('uses 5 s to connect or wait for a connection, 30 s per query and at most 10 connections', () => {
    expect(DB_CONNECT_TIMEOUT_MS).toBe(5_000)
    expect(DB_QUERY_TIMEOUT_MS).toBe(30_000)
    expect(DB_POOL_MAX).toBe(10)
    expect(HEALTH_TIMEOUT_MS).toBe(3_000)
  })
})

describe('a database that cannot be reached', () => {
  const clients: PrismaClient[] = []
  const client = (url: string, options?: Parameters<typeof createPrisma>[1]) => {
    const db = createPrisma(url, options)
    clients.push(db)
    return db
  }

  afterAll(async () => {
    await Promise.all(clients.map(db => db.$disconnect().catch(() => {})))
  })

  it('answers 503 with a fixed message when nothing listens on the port', async () => {
    const db = client('postgresql://chaos:secret@127.0.0.1:1/cardkeeper')
    for (const error of [await failure(db.$queryRaw`SELECT 1`), await failure(db.user.findMany())]) {
      expect(isDatabaseUnavailable(error), String(error)).toBe(true)
      const response = toErrorResponse(error)
      expect(response).toEqual({ status: 503, code: 'database_unavailable', message: 'Database not reachable' })
      expect(JSON.stringify(response)).not.toMatch(/127\.0\.0\.1|chaos|secret/)
    }
  })

  it('answers 503 when the host name does not resolve (a stopped container on a Docker network)', async () => {
    const error = await failure(client('postgresql://chaos:secret@cardkeeper-db.invalid:5432/cardkeeper').user.count())
    expect(isDatabaseUnavailable(error), String(error)).toBe(true)
  })

  it('answers 503 after the connect timeout when the server never answers', async () => {
    const silent = await silentServer()
    try {
      const started = Date.now()
      const error = await failure(client(silent.url, { connectTimeoutMs: 500 }).user.count())
      expect(isDatabaseUnavailable(error), String(error)).toBe(true)
      expect(Date.now() - started).toBeLessThan(5_000)
    }
    finally {
      await silent.close()
    }
  })

  it('lets the health check answer 503 within its own limit, before the Docker probe gives up', async () => {
    const silent = await silentServer()
    try {
      const started = Date.now()
      const error = await failure(checkDatabase(client(silent.url), 300))
      expect(error).toMatchObject({ status: 503, code: 'database_unavailable' })
      expect(Date.now() - started).toBeLessThan(2_000)
    }
    finally {
      await silent.close()
    }
    expect(await failure(checkDatabase(client('postgresql://chaos:secret@127.0.0.1:1/cardkeeper')))).toMatchObject({ status: 503, code: 'database_unavailable' })
  })
})

describe.skipIf(!TEST_DATABASE_URL)('a reachable database under load or with a wrong password', () => {
  const clients: PrismaClient[] = []
  const client = (url: string, options?: Parameters<typeof createPrisma>[1]) => {
    const db = createPrisma(url, options)
    clients.push(db)
    return db
  }

  beforeAll(() => {
    expect(TEST_DATABASE_URL).toBeTruthy()
  })

  afterAll(async () => {
    await Promise.all(clients.map(db => db.$disconnect().catch(() => {})))
  })

  it('passes the health check', async () => {
    await expect(checkDatabase(client(TEST_DATABASE_URL!))).resolves.toBeUndefined()
  })

  it('ends a query after the query timeout with 503, and lets a shorter one finish', async () => {
    // `pg_sleep` returns `void`, which Prisma cannot read, hence the constant column.
    const db = client(TEST_DATABASE_URL!, { queryTimeoutMs: 1_000 })
    await expect(db.$queryRaw`SELECT 1 AS ok FROM pg_sleep(0.2)`).resolves.toEqual([{ ok: 1 }])
    const error = await failure(db.$queryRaw`SELECT 1 AS ok FROM pg_sleep(3)`)
    expect(isDatabaseUnavailable(error), String(error)).toBe(true)
  })

  it('answers 503 when no connection of the pool gets free in time', async () => {
    const db = client(TEST_DATABASE_URL!, { poolMax: 1, connectTimeoutMs: 500 })
    // A Prisma query only runs once it is awaited; start it now and let it take the only connection of the pool.
    const busy = Promise.resolve(db.$queryRaw`SELECT 1 AS ok FROM pg_sleep(2)`)
    await new Promise(resolve => setTimeout(resolve, 200))
    const error = await failure(db.$queryRaw`SELECT 1`)
    expect(isDatabaseUnavailable(error), String(error)).toBe(true)
    await expect(busy).resolves.toEqual([{ ok: 1 }])
  })

  it('keeps a wrong password a 500, because it is a configuration error and not an outage', async () => {
    const url = new URL(TEST_DATABASE_URL!)
    url.password = 'certainly-not-the-password'
    const error = await failure(client(url.toString()).user.count())
    expect(isDatabaseUnavailable(error), String(error)).toBe(false)
    expect(toErrorResponse(error)).toEqual({ status: 500, code: 'internal_error', message: 'Internal server error' })
  })
})
