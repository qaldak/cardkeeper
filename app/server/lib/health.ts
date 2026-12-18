import type { PrismaClient } from '../db'
import { DATABASE_UNAVAILABLE_MESSAGE } from './api-errors'
import { isDatabaseUnavailable } from './db-errors'
import { HttpError } from './errors'

/**
 * How long the health check waits for the database: below the 5 second timeout of the Docker probe (app/Dockerfile), so
 * Docker always gets an answer, also from a paused database (decision D-21 of the change add-chaos-tests).
 */
export const HEALTH_TIMEOUT_MS = 3_000

const unavailable = (cause?: unknown) => new HttpError(503, 'database_unavailable', DATABASE_UNAVAILABLE_MESSAGE, { cause })

/** Resolves when the database answers `SELECT 1` in time; throws 503 `database_unavailable` when it is not reachable. */
export async function checkDatabase(db: Pick<PrismaClient, '$queryRaw'>, timeoutMs = HEALTH_TIMEOUT_MS): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const query = Promise.resolve(db.$queryRaw`SELECT 1`)
  // The query may still fail after the timeout has answered; that later failure is expected and not reported.
  query.catch(() => {})
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(unavailable(new Error(`No answer within ${timeoutMs} ms`))), timeoutMs)
  })
  try {
    await Promise.race([query, timeout])
  }
  catch (error) {
    if (error instanceof HttpError) {
      throw error
    }
    throw isDatabaseUnavailable(error) ? unavailable(error) : error
  }
  finally {
    clearTimeout(timer)
  }
}
