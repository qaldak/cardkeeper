import { readFileSync } from 'node:fs'
import { ENV_FILE } from './docker'

/** The published port of the chaos stack, from its env file. */
function chaosPort(): number {
  const line = readFileSync(ENV_FILE, 'utf8').split('\n').find(entry => entry.startsWith('APP_PORT='))
  return Number(line?.slice('APP_PORT='.length) ?? 3999)
}

export const BASE_URL = `http://127.0.0.1:${chaosPort()}`

export interface Answer {
  status: number
  headers: Headers
  text: string
  /** The parsed JSON body, if there is one. */
  json: unknown
}

/** The error code of an API answer (`data.code`, as `handle()` of the app sets it). */
export const codeOf = (answer: Answer) => (answer.json as { data?: { code?: string } } | null)?.data?.code

/** One browser: keeps the cookies it is given (session, language) and sends them along. */
export class Browser {
  private cookies = new Map<string, string>()

  constructor(language?: 'de' | 'en') {
    if (language) {
      this.cookies.set('cardkeeper_locale', language)
    }
  }

  async request(path: string, init: { method?: string, body?: unknown, accept?: string, timeoutMs?: number } = {}): Promise<Answer> {
    const headers: Record<string, string> = { accept: init.accept ?? 'application/json' }
    if (this.cookies.size > 0) {
      headers.cookie = [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; ')
    }
    if (init.body !== undefined) {
      headers['content-type'] = 'application/json'
    }
    const response = await fetch(`${BASE_URL}${path}`, {
      method: init.method ?? 'GET',
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      redirect: 'manual',
      signal: AbortSignal.timeout(init.timeoutMs ?? 60_000),
    })
    for (const cookie of response.headers.getSetCookie()) {
      const [pair] = cookie.split(';')
      const index = pair!.indexOf('=')
      this.cookies.set(pair!.slice(0, index).trim(), pair!.slice(index + 1).trim())
    }
    const text = await response.text()
    let json: unknown = null
    try {
      json = JSON.parse(text)
    }
    catch {
      // Pages answer with HTML.
    }
    return { status: response.status, headers: response.headers, text, json }
  }

  page(path: string) {
    return this.request(path, { accept: 'text/html' })
  }
}

const USER = 'chaos'
const INITIAL_PASSWORD = 'cardkeeper'
const PASSWORD = 'chaos-password-123'

/** Signs in as the user of the chaos stack; on the first sign-in it replaces the initial password, as the app demands. */
export async function signIn(language: 'de' | 'en' = 'en'): Promise<Browser> {
  const browser = new Browser(language)
  let login = await browser.request('/api/auth/login', { method: 'POST', body: { name: USER, password: PASSWORD } })
  if (login.status !== 200) {
    login = await browser.request('/api/auth/login', { method: 'POST', body: { name: USER, password: INITIAL_PASSWORD } })
    if (login.status !== 200) {
      throw new Error(`Sign-in failed: ${login.status} ${login.text}`)
    }
    const change = await browser.request('/api/auth/password', { method: 'PUT', body: { currentPassword: INITIAL_PASSWORD, newPassword: PASSWORD } })
    if (change.status >= 300) {
      throw new Error(`Password change failed: ${change.status} ${change.text}`)
    }
  }
  return browser
}

/** Creates a Yu-Gi-Oh! card by hand (no card database needed) and returns its id. */
export async function createCard(browser: Browser): Promise<number> {
  const answer = await browser.request('/api/cards/manual', {
    method: 'POST',
    body: { game: 'ygo', translation: { language: 'en', name: 'Chaos Token' }, set: { setCode: 'CHAOS-EN001' } },
  })
  if (answer.status >= 300) {
    throw new Error(`Creating a card failed: ${answer.status} ${answer.text}`)
  }
  return (answer.json as { id: number }).id
}
