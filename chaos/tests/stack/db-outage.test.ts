import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { Browser, codeOf, createCard, signIn } from '../../lib/api'
import { APP, compose, containerState, DB, REPO_ROOT } from '../../lib/docker'
import { sleep, timed, waitFor } from '../../lib/wait'

/** The Compose service of the database (its container is `DB`). */
const DB_SERVICE = 'db'

// The database goes away while the app runs (user instruction 2026-12-17; spec operations → Behaviour on a database
// outage, Health endpoint; user-interface → Error page; users-access → Pages lead to the sign-in without a login;
// decisions D-02, D-03, D-06, D-10, D-15, D-21 of add-chaos-tests).

const text = (language: 'de' | 'en', key: string) => {
  const [group, name] = key.split('.')
  const locale = JSON.parse(readFileSync(resolve(REPO_ROOT, `app/i18n/locales/${language}.json`), 'utf8')) as Record<string, Record<string, string>>
  return locale[group!]![name!]!
}

/** The text as it appears in HTML (Vue escapes quotes and ampersands). */
const html = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

const RECOVERY_MS = 30_000

async function dbHealthy() {
  await waitFor('db to be healthy', async () => (await containerState(DB)).health === 'healthy' || undefined, 120_000)
}

/** After the database is healthy again, `/api/health` answers 200 within 30 seconds (D-06, D-21). */
async function expectRecovery(browser: Browser) {
  await dbHealthy()
  const { ms } = await timed(() => waitFor('/api/health to answer 200', async () => (await browser.request('/api/health', { timeoutMs: 10_000 })).status === 200 || undefined, RECOVERY_MS + 5_000, 250))
  expect(ms).toBeLessThanOrEqual(RECOVERY_MS)
}

describe('database outage', () => {
  let english: Browser
  let german: Browser
  let cardId: number

  beforeAll(async () => {
    english = await signIn('en')
    german = await signIn('de')
    cardId = await createCard(english)
  })

  it('sends a page without a login to the sign-in, with the target', async () => {
    const answer = await new Browser().page('/cards/5')
    expect(answer.status).toBeGreaterThanOrEqual(300)
    expect(answer.status).toBeLessThan(400)
    const target = new URL(answer.headers.get('location') ?? '', 'http://app')
    expect(target.pathname).toBe('/login')
    expect(target.searchParams.get('next')).toBe('/cards/5')
  })

  it('stopped: answers 503 database_unavailable, keeps the user signed in and recovers without a restart', async () => {
    const before = await containerState(APP)
    await compose(['stop', DB_SERVICE])
    try {
      const cards = await english.request('/api/cards')
      expect(cards.status).toBe(503)
      expect(codeOf(cards)).toBe('database_unavailable')
      expect(cards.text).not.toMatch(/cardkeeper-chaos|chaos-app-password|5432/)

      const health = await english.request('/api/health')
      expect(health.status).toBe(503)
      expect(codeOf(health)).toBe('database_unavailable')

      // A reload of a card page: the error page with the text of the code and "try again", no sign-in page.
      for (const [browser, language] of [[english, 'en'], [german, 'de']] as const) {
        const page = await browser.page(`/cards/${cardId}`)
        expect(page.status).toBe(503)
        expect(page.headers.get('location')).toBeNull()
        expect(page.text).toContain(html(text(language, 'errors.database_unavailable')))
        expect(page.text).toContain(html(text(language, 'common.tryAgain')))
      }
    }
    finally {
      await compose(['start', DB_SERVICE])
    }
    await expectRecovery(english)

    // Trying again after the outage: the same page loads with the same cookie, no new login.
    expect((await english.page(`/cards/${cardId}`)).status).toBe(200)
    expect((await english.request('/api/auth/me')).status).toBe(200)
    const after = await containerState(APP)
    expect(after.restartCount).toBe(before.restartCount)
    expect(after.startedAt).toBe(before.startedAt)
  })

  it('paused: answers 503 instead of hanging, turns unhealthy without a restart, and recovers', async () => {
    const before = await containerState(APP)
    await compose(['pause', DB_SERVICE])
    try {
      const health = await timed(() => english.request('/api/health'))
      expect(health.value.status).toBe(503)
      expect(health.ms).toBeLessThan(5_000)

      const cards = await timed(() => english.request('/api/cards', { timeoutMs: 45_000 }))
      expect(cards.value.status).toBe(503)
      expect(codeOf(cards.value)).toBe('database_unavailable')
      expect(cards.ms).toBeLessThanOrEqual(31_000)

      // Docker reports the app unhealthy, and does not start it again (D-03).
      await waitFor('app to be unhealthy', async () => (await containerState(APP)).health === 'unhealthy' || undefined, 60_000)
      const unhealthy = await containerState(APP)
      expect(unhealthy.running).toBe(true)
      expect(unhealthy.restartCount).toBe(before.restartCount)
    }
    finally {
      await compose(['unpause', DB_SERVICE])
    }
    await expectRecovery(english)
    const after = await containerState(APP)
    expect(after.restartCount).toBe(before.restartCount)
    expect(after.startedAt).toBe(before.startedAt)
    expect((await english.request('/api/cards')).status).toBe(200)
  })

  it('restarted: answers 503 database_unavailable while it restarts and recovers without a restart of the app', async () => {
    const before = await containerState(APP)
    expect((await english.request('/api/cards')).status).toBe(200)

    // Ask for the card list again and again while the restart runs; every failed answer must be the outage answer (D-15).
    // A restart can be so short that a request waits for its connection and then succeeds, so no failure is required
    // (user decision 2026-12-18 after CI run #3 of PR #108).
    let restarting = true
    const restart = compose(['restart', DB_SERVICE]).finally(() => {
      restarting = false
    })
    const failures: string[] = []
    while (restarting) {
      const cards = await english.request('/api/cards', { timeoutMs: 45_000 })
      if (cards.status !== 200) {
        failures.push(`${cards.status} ${codeOf(cards)}`)
      }
      await sleep(50)
    }
    await restart
    expect(failures.filter(failure => failure !== '503 database_unavailable')).toEqual([])

    await expectRecovery(english)
    // The connections that the restart closed are replaced: the next requests succeed.
    await waitFor('the card list to answer 200', async () => (await english.request('/api/cards')).status === 200 || undefined, RECOVERY_MS)
    const after = await containerState(APP)
    expect(after.restartCount).toBe(before.restartCount)
    expect(after.startedAt).toBe(before.startedAt)
  })
})
