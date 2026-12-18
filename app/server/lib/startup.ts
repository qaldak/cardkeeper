import { loadConfig } from './config'

/**
 * Checks the configuration at startup (spec operations → Check of the configuration at startup): synchronously, so a bad
 * value ends the start with its message instead of failing requests later (decision D-05 of the change add-chaos-tests).
 */
export function checkConfigAtStartup(env: Record<string, string | undefined> = process.env): void {
  try {
    loadConfig(env)
  }
  catch (error) {
    console.error(`The configuration is invalid: ${(error as Error).message}`)
    throw error
  }
}
