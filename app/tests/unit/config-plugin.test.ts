import { readdirSync, readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkConfigAtStartup } from '../../server/lib/startup'

const VALID = { SESSION_SECRET: 'x'.repeat(32), USERS: 'anna' }

// The configuration is checked in an own startup step (decision D-05 of add-chaos-tests): the first Nitro plugin, which
// throws synchronously, so a bad value ends the start instead of becoming a rejected promise of a later plugin.
describe('startup check of the configuration', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('is done by the first plugin (Nitro registers them in the order of their paths), synchronously', () => {
    const files = readdirSync('server/plugins').sort((a, b) => a.localeCompare(b))
    expect(files[0]).toBe('00.config.ts')
    const source = readFileSync('server/plugins/00.config.ts', 'utf8')
    expect(source).toContain('checkConfigAtStartup()')
    expect(source).not.toMatch(/async|await/)
  })

  it('throws synchronously on a bad value, naming the variable, and logs it', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => checkConfigAtStartup({ ...VALID, SESSION_SECRET: 'short' })).toThrow(/SESSION_SECRET/)
    expect(() => checkConfigAtStartup({ ...VALID, USERS: ',' })).toThrow(/USERS/)
    expect(error).toHaveBeenCalledTimes(2)
    expect(String(error.mock.calls[0]![0])).toMatch(/configuration is invalid.*SESSION_SECRET/)
  })

  it('returns nothing to wait for when the configuration is valid', () => {
    expect(checkConfigAtStartup(VALID)).toBeUndefined()
  })
})
