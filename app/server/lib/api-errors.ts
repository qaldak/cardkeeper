import { ZodError } from 'zod'
import { isDatabaseUnavailable } from './db-errors'
import { HttpError } from './errors'

export interface ErrorResponse {
  status: number
  code: string
  message: string
  issues?: { path: string, message: string }[]
}

/** Maps any thrown value to a safe API error. Unknown errors never leak their message. */
export function toErrorResponse(error: unknown): ErrorResponse {
  if (error instanceof HttpError) {
    return { status: error.status, code: error.code, message: error.message }
  }
  if (error instanceof ZodError) {
    return {
      status: 400,
      code: 'validation_error',
      message: 'Invalid request',
      issues: error.issues.map(issue => ({ path: issue.path.join('.'), message: issue.message })),
    }
  }
  // A fixed message: the message of the driver names the host, the port and the role (spec security → API errors carry
  // no internal details).
  if (isDatabaseUnavailable(error)) {
    return { status: 503, code: 'database_unavailable', message: DATABASE_UNAVAILABLE_MESSAGE }
  }
  return { status: 500, code: 'internal_error', message: 'Internal server error' }
}

export const DATABASE_UNAVAILABLE_MESSAGE = 'Database not reachable'

/** Prisma "unique constraint failed". */
export function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2002'
}
