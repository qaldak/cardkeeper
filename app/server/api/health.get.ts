import { checkDatabase } from '../lib/health'

// Liveness/readiness probe: 200 only if the database answers within 3 seconds, 503 `database_unavailable` if it is not
// reachable (spec operations → Health endpoint).
export default handle(async () => {
  await checkDatabase(useServices().db)
  return { status: 'ok' }
})
