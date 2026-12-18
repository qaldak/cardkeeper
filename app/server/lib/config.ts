import { resolve } from 'node:path'
import { parseDuration, parseOptionalDuration } from './duration'
import { USERNAME_PATTERN } from '../../shared/utils/users'

export interface AppConfig {
  /** Price source used for list prices and totals (e.g. "cardmarket"). */
  priceSource: string
  /** Directory on the card-images volume. */
  imageDir: string
  maxUploadBytes: number
  /** Secret that seals the session cookies; changing it logs everybody out. */
  sessionSecret: string
  /** Users that are created at startup when they do not exist yet (from USERS). */
  users: string[]
  ygoBaseUrl: string
  tcgdexBaseUrl: string
  /** Exchange-rate service (Frankfurter, ECB reference rates). */
  exchangeRateBaseUrl: string
  /** Currency the prices are shown in as well (from DISPLAY_CURRENCY, e.g. "CHF"); `null` shows them in the currency of their source only. */
  displayCurrency: string | null
  priceRefresh: PriceRefreshConfig
}

/** The scheduled reload of the prices (from PRICE_REFRESH_*). */
export interface PriceRefreshConfig {
  /** How old the prices of a card may get before they are loaded again, in milliseconds; `null` switches the reload off. */
  after: number | null
  /** How many cards are reloaded in one go (one tranche). */
  batchSize: number
  /** The least time between two tranches, in milliseconds. */
  batchEvery: number
  /** The pause between two requests to a card database, in milliseconds. */
  delayMs: number
}

function positiveNumber(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined || value.trim() === '') {
    return fallback
  }
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive number, got "${value}"`)
  }
  return parsed
}

const MIN_SECRET_LENGTH = 32

/** "chf" → "CHF"; empty means not set. */
function currencyCode(value: string | undefined, name: string): string | null {
  const code = value?.trim().toUpperCase() ?? ''
  if (code === '') {
    return null
  }
  if (!/^[A-Z]{3}$/.test(code)) {
    throw new Error(`${name} must be a three-letter currency code such as CHF, got "${value}"`)
  }
  return code
}

// The card databases limit the requests (YGOPRODeck: 20 per second, and blocks for an hour above that): the pause between
// two requests has a floor, and a tranche is not started more often than once an hour.
const MIN_DELAY_MS = 100
const MIN_BATCH_EVERY_MS = 3_600_000

function priceRefresh(env: Record<string, string | undefined>): PriceRefreshConfig {
  const delayMs = Math.round(positiveNumber(env.PRICE_REFRESH_DELAY_MS, 500, 'PRICE_REFRESH_DELAY_MS'))
  if (delayMs < MIN_DELAY_MS) {
    throw new Error(`PRICE_REFRESH_DELAY_MS must be at least ${MIN_DELAY_MS}: the card databases limit the requests per second`)
  }
  const batchEvery = parseDuration(env.PRICE_REFRESH_BATCH_EVERY?.trim() || '1d', 'PRICE_REFRESH_BATCH_EVERY')
  if (batchEvery < MIN_BATCH_EVERY_MS) {
    throw new Error('PRICE_REFRESH_BATCH_EVERY must be at least 1h')
  }
  return {
    after: parseOptionalDuration(env.PRICE_REFRESH_AFTER, '1w', 'PRICE_REFRESH_AFTER'),
    batchSize: Math.round(positiveNumber(env.PRICE_REFRESH_BATCH_SIZE, 300, 'PRICE_REFRESH_BATCH_SIZE')),
    batchEvery,
    delayMs,
  }
}

/**
 * "anna, max,sven" → ["anna", "max", "sven"]; a name that appears twice (in any case) is kept once. An unset USERS gives
 * no users (Compose refuses it before the start, `${USERS:?}`); a USERS that is set but names nobody (empty, ",") is an
 * error (decisions D-13, D-24 of the change add-chaos-tests).
 */
function parseUsers(value: string | undefined): string[] {
  const seen = new Set<string>()
  const users: string[] = []
  for (const name of (value ?? '').split(',').map(entry => entry.trim()).filter(Boolean)) {
    if (!USERNAME_PATTERN.test(name)) {
      throw new Error(`USERS contains an invalid name "${name}" (letters, digits, space and . _ @ + - are allowed)`)
    }
    if (!seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase())
      users.push(name)
    }
  }
  if (value !== undefined && users.length === 0) {
    throw new Error('USERS is set but names nobody; list at least one user, e.g. USERS=anna,max')
  }
  return users
}

/** The base URL of an external service: an absolute http(s) URL, or the default when the variable is unset or blank. */
function serviceUrl(value: string | undefined, fallback: string, name: string): string {
  const url = value?.trim() ?? ''
  if (url === '') {
    return fallback
  }
  let parsed: URL
  try {
    parsed = new URL(url)
  }
  catch {
    throw new Error(`${name} must be an http(s) URL, got "${value}"`)
  }
  if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || parsed.hostname === '') {
    throw new Error(`${name} must be an http(s) URL, got "${value}"`)
  }
  return url
}

function sessionSecret(value: string | undefined): string {
  const secret = value?.trim() ?? ''
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(`SESSION_SECRET must be set to a random value of at least ${MIN_SECRET_LENGTH} characters (e.g. openssl rand -hex 32)`)
  }
  return secret
}

export function loadConfig(env: Record<string, string | undefined> = process.env): AppConfig {
  return {
    priceSource: env.PRICE_SOURCE?.trim() || 'cardmarket',
    imageDir: resolve(env.IMAGE_DIR?.trim() || '/data/card-images'),
    maxUploadBytes: Math.round(positiveNumber(env.MAX_UPLOAD_MB, 5, 'MAX_UPLOAD_MB') * 1024 * 1024),
    sessionSecret: sessionSecret(env.SESSION_SECRET),
    users: parseUsers(env.USERS),
    ygoBaseUrl: serviceUrl(env.YGOPRODECK_API_URL, 'https://db.ygoprodeck.com/api/v7', 'YGOPRODECK_API_URL'),
    tcgdexBaseUrl: serviceUrl(env.TCGDEX_API_URL, 'https://api.tcgdex.net/v2', 'TCGDEX_API_URL'),
    exchangeRateBaseUrl: serviceUrl(env.EXCHANGE_RATE_API_URL, 'https://api.frankfurter.dev/v1', 'EXCHANGE_RATE_API_URL'),
    displayCurrency: currencyCode(env.DISPLAY_CURRENCY, 'DISPLAY_CURRENCY'),
    priceRefresh: priceRefresh(env),
  }
}
