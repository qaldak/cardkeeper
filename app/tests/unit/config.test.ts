import { describe, expect, it } from 'vitest'
import { resolve } from 'node:path'
import { loadConfig } from '../../server/lib/config'

const SECRET = 'x'.repeat(32)
const env = (extra: Record<string, string> = {}) => ({ SESSION_SECRET: SECRET, ...extra })

describe('loadConfig', () => {
  it('uses documented defaults', () => {
    expect(loadConfig(env())).toEqual({
      priceSource: 'cardmarket',
      imageDir: resolve('/data/card-images'),
      maxUploadBytes: 5 * 1024 * 1024,
      sessionSecret: SECRET,
      users: [],
      ygoBaseUrl: 'https://db.ygoprodeck.com/api/v7',
      tcgdexBaseUrl: 'https://api.tcgdex.net/v2',
      exchangeRateBaseUrl: 'https://api.frankfurter.dev/v1',
      displayCurrency: null,
      priceRefresh: { after: 7 * 24 * 3_600_000, batchSize: 300, batchEvery: 24 * 3_600_000, delayMs: 500 },
    })
  })

  it('reads the display currency in upper case, and rejects what is no currency code', () => {
    expect(loadConfig(env({ DISPLAY_CURRENCY: ' chf ' })).displayCurrency).toBe('CHF')
    expect(loadConfig(env({ DISPLAY_CURRENCY: '' })).displayCurrency).toBeNull()
    expect(() => loadConfig(env({ DISPLAY_CURRENCY: 'Franken' }))).toThrow(/DISPLAY_CURRENCY/)
  })

  it('reads overrides from the environment', () => {
    const config = loadConfig(env({
      PRICE_SOURCE: 'tcgplayer',
      IMAGE_DIR: '/tmp/images',
      MAX_UPLOAD_MB: '1.5',
      USERS: 'anna, Max,sven',
      YGOPRODECK_API_URL: 'http://localhost:9999/api',
      TCGDEX_API_URL: 'http://localhost:9998/v2',
    }))
    expect(config).toMatchObject({
      priceSource: 'tcgplayer',
      imageDir: '/tmp/images',
      maxUploadBytes: 1.5 * 1024 * 1024,
      users: ['anna', 'Max', 'sven'],
      ygoBaseUrl: 'http://localhost:9999/api',
      tcgdexBaseUrl: 'http://localhost:9998/v2',
    })
  })

  it('rejects an invalid upload limit', () => {
    expect(() => loadConfig(env({ MAX_UPLOAD_MB: '0' }))).toThrow(/MAX_UPLOAD_MB/)
    expect(() => loadConfig(env({ MAX_UPLOAD_MB: 'abc' }))).toThrow(/MAX_UPLOAD_MB/)
  })

  it('needs a long enough session secret', () => {
    expect(() => loadConfig({})).toThrow(/SESSION_SECRET/)
    expect(() => loadConfig({ SESSION_SECRET: 'short' })).toThrow(/SESSION_SECRET/)
    expect(() => loadConfig({ SESSION_SECRET: `  ${SECRET}  ` })).not.toThrow()
  })

  it('reads the users, ignoring blanks and names that appear twice', () => {
    expect(loadConfig(env({ USERS: ' anna ,, Anna,max,' })).users).toEqual(['anna', 'max'])
    expect(loadConfig(env({ USERS: 'anna,,max' })).users).toEqual(['anna', 'max'])
  })

  // A USERS that is set must name somebody; an unset USERS is left to Compose (`${USERS:?}`) and the warning about an
  // empty user table (decisions D-13, D-24 of add-chaos-tests).
  it.each(['', ',', ' , ', ',,,'])('rejects USERS=%j without any valid name', (value) => {
    expect(() => loadConfig(env({ USERS: value }))).toThrow(/USERS/)
  })

  it('accepts an unset USERS', () => {
    expect(loadConfig(env()).users).toEqual([])
  })

  it('rejects a user name with unusual characters', () => {
    expect(() => loadConfig(env({ USERS: 'anna,<b>' }))).toThrow(/USERS/)
  })

  describe('URLs of the external services', () => {
    const VARIABLES = [
      ['YGOPRODECK_API_URL', 'ygoBaseUrl'],
      ['TCGDEX_API_URL', 'tcgdexBaseUrl'],
      ['EXCHANGE_RATE_API_URL', 'exchangeRateBaseUrl'],
    ] as const

    it.each(VARIABLES)('rejects an invalid %s with its name in the message', (name) => {
      for (const value of ['not a url', 'ftp://example.com/api', 'example.com/api', 'http://']) {
        expect(() => loadConfig(env({ [name]: value })), value).toThrow(new RegExp(name))
      }
    })

    it.each(VARIABLES)('accepts an http(s) URL for %s and keeps the default when it is unset or blank', (name, key) => {
      expect(loadConfig(env({ [name]: 'http://localhost:8080/api/' }))[key]).toBe('http://localhost:8080/api/')
      expect(loadConfig(env({ [name]: ' https://mirror.example.org/v2 ' }))[key]).toBe('https://mirror.example.org/v2')
      expect(loadConfig(env({ [name]: '  ' }))[key]).toBe(loadConfig(env())[key])
    })
  })

  describe('scheduled price reload', () => {
    const DAY = 24 * 3_600_000

    it('reads the interval, the tranche and the pause', () => {
      expect(loadConfig(env({ PRICE_REFRESH_AFTER: '3d', PRICE_REFRESH_BATCH_SIZE: '40', PRICE_REFRESH_BATCH_EVERY: '12h', PRICE_REFRESH_DELAY_MS: '250' })).priceRefresh)
        .toEqual({ after: 3 * DAY, batchSize: 40, batchEvery: 12 * 3_600_000, delayMs: 250 })
      expect(loadConfig(env({ PRICE_REFRESH_AFTER: '2 weeks' })).priceRefresh.after).toBe(14 * DAY)
      expect(loadConfig(env({ PRICE_REFRESH_AFTER: '1mo' })).priceRefresh.after).toBe(30 * DAY)
      expect(loadConfig(env({ PRICE_REFRESH_AFTER: '1d' })).priceRefresh.after).toBe(DAY)
    })

    it('can be switched off', () => {
      for (const off of ['off', 'OFF', 'never', '0']) {
        expect(loadConfig(env({ PRICE_REFRESH_AFTER: off })).priceRefresh.after).toBeNull()
      }
    })

    it('rejects values it cannot read and values that would hammer the card databases', () => {
      expect(() => loadConfig(env({ PRICE_REFRESH_AFTER: 'weekly' }))).toThrow(/PRICE_REFRESH_AFTER/)
      expect(() => loadConfig(env({ PRICE_REFRESH_AFTER: '5' }))).toThrow(/unit/)
      expect(() => loadConfig(env({ PRICE_REFRESH_AFTER: '0d' }))).toThrow(/PRICE_REFRESH_AFTER/)
      expect(() => loadConfig(env({ PRICE_REFRESH_BATCH_EVERY: '30min' }))).toThrow(/PRICE_REFRESH_BATCH_EVERY/)
      expect(() => loadConfig(env({ PRICE_REFRESH_BATCH_EVERY: '1h' })).priceRefresh.batchEvery).not.toThrow()
      expect(() => loadConfig(env({ PRICE_REFRESH_DELAY_MS: '50' }))).toThrow(/at least 100/)
      expect(() => loadConfig(env({ PRICE_REFRESH_BATCH_SIZE: '0' }))).toThrow(/PRICE_REFRESH_BATCH_SIZE/)
    })
  })
})
