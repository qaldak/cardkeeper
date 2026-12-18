import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HttpError } from '../../server/lib/errors'
import { createRegistry } from '../../server/tcg/registry'
import { createYgoAdapter } from '../../server/tcg/ygo/adapter'
import { shortTimeouts } from '../helpers/network'
import { createFakeYgoServer, DARK_MAGICIAN } from '../helpers/ygo-fake'

const fixture = JSON.parse(readFileSync(new URL('../fixtures/ygo-dark-magician.json', import.meta.url), 'utf8')) as { data: unknown[] }

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

function adapterWith(fetchFn: typeof fetch) {
  return createYgoAdapter({ baseUrl: 'https://ygo.test/api/v7/', fetchFn })
}

function requestedUrl(fetchFn: ReturnType<typeof vi.fn>): URL {
  return fetchFn.mock.calls[0]![0] as URL
}

describe('YGO adapter: mapping', () => {
  const adapter = adapterWith(vi.fn() as unknown as typeof fetch)
  const card = adapter.mapToCommonSchema(fixture.data[0])

  it('maps the common fields', () => {
    expect(card.externalId).toBe('46986414')
    expect(card.name).toBe('Dark Magician')
    expect(card.description).toBe('The ultimate wizard in terms of attack and defense.')
    expect(card.language).toBe('en')
  })

  it('maps game specific attributes', () => {
    expect(card.attributes).toMatchObject({
      passcode: '46986414',
      type: 'Normal Monster',
      race: 'Spellcaster',
      attribute: 'DARK',
      atk: 2500,
      def: 2100,
      level: 7,
      archetype: 'Dark Magician',
    })
    expect(card.attributes).not.toHaveProperty('scale')
    expect(card.attributes).not.toHaveProperty('linkval')
  })

  it('maps printings', () => {
    expect(card.sets).toEqual([
      { setCode: 'LOB-005', setName: 'Legend of Blue Eyes White Dragon', rarity: 'Ultra Rare' },
      { setCode: 'LOB-EN005', setName: 'Legend of Blue Eyes White Dragon', rarity: 'Secret Rare' },
    ])
  })

  it('maps images and keeps the raw payload', () => {
    expect(card.images).toEqual([{
      url: 'https://images.ygoprodeck.com/images/cards/46986414.jpg',
      smallUrl: 'https://images.ygoprodeck.com/images/cards_small/46986414.jpg',
    }])
    expect(card.raw).toBe(fixture.data[0])
  })

  it('maps marketplace prices with their own currency and skips zero prices', () => {
    expect(card.prices).toEqual([
      { source: 'cardmarket', price: 0.05, currency: 'EUR' },
      { source: 'tcgplayer', price: 0.17, currency: 'USD' },
      { source: 'ebay', price: 1.29, currency: 'USD' },
      { source: 'amazon', price: 1.99, currency: 'USD' },
    ])
  })

  it('tolerates cards without printings, images and prices', () => {
    const minimal = adapter.mapToCommonSchema({ id: 1, name: 'Minimal' }, 'de')
    expect(minimal).toMatchObject({ externalId: '1', description: null, language: 'de', sets: [], images: [], prices: [] })
  })

  it('rejects malformed card payloads with a 502', () => {
    expect(() => adapter.mapToCommonSchema({ id: 'x' })).toThrow(HttpError)
    try {
      adapter.mapToCommonSchema({ name: 'no id' })
    }
    catch (error) {
      expect((error as HttpError).status).toBe(502)
      expect((error as HttpError).code).toBe('upstream_invalid_response')
    }
  })

  it('rejects unsupported languages', () => {
    expect(() => adapter.mapToCommonSchema(fixture.data[0], 'xx')).toThrow(/Unsupported/)
  })
})

describe('YGO adapter: Link monsters and unexpected values', () => {
  const adapter = adapterWith(vi.fn() as unknown as typeof fetch)

  it('maps the answer of the real API for a Link monster (def is null)', () => {
    const real = JSON.parse(readFileSync(new URL('../fixtures/ygo-link-monster.json', import.meta.url), 'utf8')) as { data: unknown[] }
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const card = adapter.mapToCommonSchema(real.data[0])
    expect(card).toMatchObject({ externalId: '24361622', name: 'Hieratic Seal of the Heavenly Spheres' })
    expect(card.attributes).toMatchObject({ type: 'Link Monster', atk: 0, linkval: 2, linkmarkers: ['Bottom-Left', 'Bottom-Right'], archetype: 'Hieratic' })
    expect(card.attributes).not.toHaveProperty('def')
    expect(card.sets.map(set => set.setCode)).toEqual(['RA02-EN039', 'RA02-EN039', 'BLCR-EN090', 'DUPO-EN027', 'SDWD-EN040'])
    expect(card.images[0]!.url).toBe('https://images.ygoprodeck.com/images/cards/24361622.jpg')
    expect(card.prices.map(price => price.source)).toEqual(['cardmarket', 'tcgplayer', 'ebay', 'amazon', 'coolstuffinc'])
    // null is "not there": nothing to report.
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
  })
  const link = {
    id: 24361622,
    name: 'Link Spider',
    type: 'Link Monster',
    frameType: 'link',
    desc: 'A link monster.',
    race: 'Cyberse',
    attribute: 'EARTH',
    atk: 1000,
    linkval: 1,
    linkmarkers: ['Bottom'],
    typeline: ['Cyberse', 'Link', 'Normal'],
    card_sets: [{ set_name: 'Starter Deck: Link Strike', set_code: 'SDLS-EN043', set_rarity: 'Common' }],
    card_images: [{ id: 24361622, image_url: 'https://images.ygoprodeck.com/images/cards/24361622.jpg', image_url_small: 'https://images.ygoprodeck.com/images/cards_small/24361622.jpg' }],
    card_prices: [{ cardmarket_price: '0.50' }],
  }

  it('maps a Link monster: link rating and markers, no level and no DEF', () => {
    const card = adapter.mapToCommonSchema(link)
    expect(card.attributes).toMatchObject({ type: 'Link Monster', frameType: 'link', atk: 1000, linkval: 1, linkmarkers: ['Bottom'] })
    expect(card.attributes).not.toHaveProperty('def')
    expect(card.attributes).not.toHaveProperty('level')
    expect(card.sets).toHaveLength(1)
  })

  it('accepts null for the fields a Link monster does not have', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const card = adapter.mapToCommonSchema({ ...link, def: null, level: null, scale: null, archetype: null })
    expect(card.attributes).toMatchObject({ atk: 1000, linkval: 1 })
    expect(card.attributes).not.toHaveProperty('def')
    expect(card.attributes).not.toHaveProperty('level')
    // null is "not there", nothing to report.
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
  })

  it('leaves out a field with an unexpected value instead of rejecting the card, and logs it once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const odd = { ...link, id: 777, atk: '?', linkval: { value: 1 }, card_sets: [{ set_name: 'No code' }, ...link.card_sets] }
    const card = adapter.mapToCommonSchema(odd)
    expect(card.name).toBe('Link Spider')
    expect(card.attributes).not.toHaveProperty('atk')
    expect(card.attributes).not.toHaveProperty('linkval')
    expect(card.attributes).toMatchObject({ linkmarkers: ['Bottom'] })
    expect(card.sets).toEqual([{ setCode: 'SDLS-EN043', setName: 'Starter Deck: Link Strike', rarity: 'Common' }])
    expect(card.raw).toBe(odd)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0]![0])).toContain('Card 777')
    expect(String(warn.mock.calls[0]![0])).toContain('atk="?"')
    expect(String(warn.mock.calls[0]![0])).toContain('linkval={"value":1}')
    adapter.mapToCommonSchema(odd)
    expect(warn).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })

  it('still finds the other cards when one card of a search is unusable', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const search = adapterWith(vi.fn().mockResolvedValue(json({ data: [link, { name: 'no id' }, { id: 5, name: 'Other' }] })))
    expect((await search.searchCards('link')).map(card => card.name)).toEqual(['Link Spider', 'Other'])
    const onlyBroken = adapterWith(vi.fn().mockResolvedValue(json({ data: [{ name: 'no id' }] })))
    await expect(onlyBroken.searchCards('x')).rejects.toMatchObject({ status: 502, code: 'upstream_invalid_response' })
    warn.mockRestore()
  })
})

describe('YGO adapter: search by set code', () => {
  const urlOf = (call: unknown[]) => call[0] as URL
  const endpointAndQuery = (fetchFn: ReturnType<typeof vi.fn>) =>
    fetchFn.mock.calls.map(call => `${urlOf(call).pathname.split('/').pop()}?${urlOf(call).searchParams.toString()}`)
  const noSet = () => json({ error: 'No card set found matching your query.' }, 400)
  const print = { id: 46986414, name: 'Dark Magician', set_name: 'Legendary 5D Duelists', set_code: 'L5DD-ENA15', set_rarity: 'Common' }

  it('finds the card of a set code', async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(json(print)).mockResolvedValueOnce(json(fixture))
    const results = await adapterWith(fetchFn).searchCards('L5DD-ENA15', 'en')
    expect(results.map(card => card.externalId)).toEqual(['46986414'])
    expect(endpointAndQuery(fetchFn)).toEqual(['cardsetsinfo.php?setcode=L5DD-ENA15', 'cardinfo.php?id=46986414'])
  })

  it('writes the code in capitals and takes the card in the language asked for', async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(json(print)).mockResolvedValueOnce(json(fixture))
    const results = await adapterWith(fetchFn).searchCards(' l5dd-ena15 ', 'de')
    expect(results[0]!.language).toBe('de')
    expect(endpointAndQuery(fetchFn)).toEqual(['cardsetsinfo.php?setcode=L5DD-ENA15', 'cardinfo.php?id=46986414&language=de'])
  })

  it('looks for the English code when the code of another language finds nothing', async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(noSet()).mockResolvedValueOnce(json(print)).mockResolvedValueOnce(json(fixture))
    const results = await adapterWith(fetchFn).searchCards('L5DD-DEA15', 'de')
    expect(results.map(card => card.externalId)).toEqual(['46986414'])
    expect(endpointAndQuery(fetchFn)).toEqual([
      'cardsetsinfo.php?setcode=L5DD-DEA15',
      'cardsetsinfo.php?setcode=L5DD-ENA15',
      'cardinfo.php?id=46986414&language=de',
    ])
  })

  it('does not look for the English code when the typed one is found', async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(json({ ...print, set_code: 'L5DD-DEA15' })).mockResolvedValueOnce(json(fixture))
    await adapterWith(fetchFn).searchCards('L5DD-DEA15', 'de')
    expect(endpointAndQuery(fetchFn)[0]).toBe('cardsetsinfo.php?setcode=L5DD-DEA15')
    expect(endpointAndQuery(fetchFn)).toHaveLength(2)
  })

  it('asks for a set code once for the German and the English search of one lookup', async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(json(print))
      .mockResolvedValueOnce(json({ error: 'No card matching your query was found in the database.' }, 400))
      .mockResolvedValueOnce(json(fixture))
    const adapter = adapterWith(fetchFn)
    expect(await adapter.searchCards('L5DD-ENA15', 'de')).toEqual([])
    expect((await adapter.searchCards('L5DD-ENA15', 'en')).map(card => card.externalId)).toEqual(['46986414'])
    expect(endpointAndQuery(fetchFn).filter(entry => entry.startsWith('cardsetsinfo'))).toHaveLength(1)
  })

  it('accepts a list of prints and a passcode as text', async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(json({ data: [{ ...print, id: '46986414' }] })).mockResolvedValueOnce(json(fixture))
    expect((await adapterWith(fetchFn).searchCards('NEWSET-EN001', 'en')).map(card => card.externalId)).toEqual(['46986414'])
  })

  it('searches the text as a name when it looks like a set code but there is no such print', async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(noSet()).mockResolvedValueOnce(noSet()).mockResolvedValueOnce(json(fixture))
    const results = await adapterWith(fetchFn).searchCards('XXXX-DE999', 'en')
    expect(endpointAndQuery(fetchFn)).toEqual([
      'cardsetsinfo.php?setcode=XXXX-DE999',
      'cardsetsinfo.php?setcode=XXXX-EN999',
      'cardinfo.php?fname=XXXX-DE999',
    ])
    expect(results).toHaveLength(1)
  })

  it('does not ask for a set code when the text is a name or a passcode', async () => {
    const fetchFn = vi.fn().mockImplementation(() => Promise.resolve(json(fixture)))
    await adapterWith(fetchFn).searchCards('Dark Magician', 'en')
    await adapterWith(fetchFn).searchCards('46986414', 'en')
    expect(endpointAndQuery(fetchFn).some(entry => entry.startsWith('cardsetsinfo'))).toBe(false)
  })

  it('reports errors of the API instead of finding nothing', async () => {
    await expect(adapterWith(vi.fn().mockResolvedValue(new Response('', { status: 500 }))).searchCards('LOB-EN005', 'en'))
      .rejects.toMatchObject({ status: 502, code: 'upstream_error' })
    await expect(adapterWith(vi.fn().mockResolvedValue(new Response('', { status: 429 }))).searchCards('LOB-EN005', 'en'))
      .rejects.toMatchObject({ status: 429 })
    await expect(adapterWith(vi.fn().mockResolvedValue(json({ unexpected: true }))).searchCards('LOB-EN005', 'en'))
      .rejects.toMatchObject({ status: 502, code: 'upstream_invalid_response' })
  })
})

describe('YGO adapter: sets', () => {
  const urlOf = (call: unknown[]) => call[0] as URL
  const card = (id: number, name: string, sets: { set_name: string, set_code: string, set_rarity?: string }[]) => ({ id, name, card_sets: sets })
  const SET = 'Structure Deck: Albaz Strike'
  const answer = (data: unknown[]) => json({ data })

  it('lists the sets, the newest first', async () => {
    const fetchFn = vi.fn().mockResolvedValue(json([
      { set_name: 'Old Set', set_code: 'OLD', num_of_cards: 10, tcg_date: '2002-03-08' },
      { set_name: SET, set_code: 'SDAZ', num_of_cards: 43, tcg_date: '2021-12-03' },
      { set_name: 'Undated', num_of_cards: null, tcg_date: null },
      { broken: true },
    ]))
    const sets = await adapterWith(fetchFn).listSets!()
    expect(urlOf(fetchFn.mock.calls[0]!).pathname.endsWith('/cardsets.php')).toBe(true)
    expect(sets.map(set => set.name)).toEqual([SET, 'Old Set', 'Undated'])
    expect(sets[0]).toEqual({ id: SET, name: SET, logoUrl: null, official: 43, total: 43, code: 'SDAZ', releasedAt: '2021-12-03' })
    expect(sets[2]).toMatchObject({ official: null, code: null, releasedAt: null })
  })

  it('reports a set list that is no list or an error of the API', async () => {
    await expect(adapterWith(vi.fn().mockResolvedValue(json({ unexpected: 1 }))).listSets!()).rejects.toMatchObject({ status: 502, code: 'upstream_invalid_response' })
    await expect(adapterWith(vi.fn().mockResolvedValue(new Response('', { status: 500 }))).listSets!()).rejects.toMatchObject({ status: 502, code: 'upstream_error' })
  })

  it('lists the cards of a set with their prints in that set only, in the order of the set', async () => {
    const english = [
      card(2, 'Card B', [{ set_name: 'Other Set', set_code: 'OTH-EN001', set_rarity: 'Rare' }, { set_name: SET, set_code: 'SDAZ-EN002', set_rarity: 'Common' }]),
      card(10, 'Card J', [{ set_name: SET, set_code: 'SDAZ-EN010', set_rarity: 'Super Rare' }, { set_name: SET, set_code: 'SDAZ-EN010', set_rarity: 'Common' }, { set_name: SET, set_code: 'SDAZ-EN010', set_rarity: 'Common' }]),
      card(1, 'Card A', [{ set_name: SET.toLowerCase(), set_code: 'SDAZ-EN001' }]),
      card(99, 'Not in the set', [{ set_name: 'Other Set', set_code: 'OTH-EN002' }]),
      { name: 'no id' },
    ]
    const fetchFn = vi.fn().mockResolvedValue(answer(english))
    const cards = await adapterWith(fetchFn).listSetCards!(SET, 'en')
    expect(urlOf(fetchFn.mock.calls[0]!).searchParams.get('cardset')).toBe(SET)
    expect(cards!.map(entry => [entry.id, entry.number])).toEqual([['1', 'SDAZ-EN001'], ['2', 'SDAZ-EN002'], ['10', 'SDAZ-EN010']])
    expect(cards![1]!.prints).toEqual([{ setCode: 'SDAZ-EN002', rarity: 'Common' }])
    expect(cards![2]!.prints).toEqual([{ setCode: 'SDAZ-EN010', rarity: 'Super Rare' }, { setCode: 'SDAZ-EN010', rarity: 'Common' }])
    expect(cards![0]!.prints).toEqual([{ setCode: 'SDAZ-EN001', rarity: null }])
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('takes the names of the language asked for, and the English ones where it has none', async () => {
    const english = [card(1, 'Card A', [{ set_name: SET, set_code: 'SDAZ-EN001' }]), card(2, 'Card B', [{ set_name: SET, set_code: 'SDAZ-EN002' }])]
    const german = [card(1, 'Karte A', [{ set_name: SET, set_code: 'SDAZ-EN001' }])]
    const fetchFn = vi.fn().mockResolvedValueOnce(answer(english)).mockResolvedValueOnce(answer(german))
    const cards = await adapterWith(fetchFn).listSetCards!(SET, 'de')
    expect(cards!.map(entry => entry.name)).toEqual(['Karte A', 'Card B'])
    expect(urlOf(fetchFn.mock.calls[1]!).searchParams.get('language')).toBe('de')
  })

  it('still lists the set when the names of the language cannot be had', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const fetchFn = vi.fn().mockResolvedValueOnce(answer([card(1, 'Card A', [{ set_name: SET, set_code: 'SDAZ-EN001' }])])).mockResolvedValueOnce(new Response('', { status: 500 }))
    expect((await adapterWith(fetchFn).listSetCards!(SET, 'de'))!.map(entry => entry.name)).toEqual(['Card A'])
    warn.mockRestore()
  })

  it('passes the rate limit on instead of falling back to English names', async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(answer([card(1, 'Card A', [{ set_name: SET, set_code: 'SDAZ-EN001' }])])).mockResolvedValueOnce(new Response('', { status: 429 }))
    await expect(adapterWith(fetchFn).listSetCards!(SET, 'de')).rejects.toMatchObject({ status: 429, code: 'upstream_rate_limited' })
  })

  it('answers null for a set that does not exist', async () => {
    const fetchFn = vi.fn().mockResolvedValue(json({ error: 'No card matching your query was found in the database.' }, 400))
    expect(await adapterWith(fetchFn).listSetCards!('Nope', 'en')).toBeNull()
  })
})

describe('YGO adapter: prices', () => {
  const urlOf = (call: unknown[]) => call[0] as URL
  const priced = (id: number, cardmarket: string) => ({ id, name: `Card ${id}`, card_prices: [{ cardmarket_price: cardmarket, tcgplayer_price: '0.00', ebay_price: '1.50', amazon_price: '0', coolstuffinc_price: '0' }] })

  it('asks for several cards in one request and maps their prices', async () => {
    const fetchFn = vi.fn().mockResolvedValue(json({ data: [priced(1, '2.50'), priced(2, '0.00'), { name: 'no id' }] }))
    const adapter = adapterWith(fetchFn)
    expect(adapter.priceBatchSize).toBe(20)
    const prices = await adapter.fetchPrices!([{ externalId: '1', language: 'en' }, { externalId: '2', language: 'de' }, { externalId: '3', language: 'en' }, { externalId: 'x1', language: 'en' }])
    expect(urlOf(fetchFn.mock.calls[0]!).searchParams.get('id')).toBe('1,2,3')
    expect(urlOf(fetchFn.mock.calls[0]!).searchParams.has('language')).toBe(false)
    expect(prices.get('1')).toEqual([{ source: 'cardmarket', price: 2.5, currency: 'EUR' }, { source: 'ebay', price: 1.5, currency: 'USD' }])
    // A card without a price is known, but has nothing to add; a card that is not in the answer is not known.
    expect(prices.get('2')).toEqual([{ source: 'ebay', price: 1.5, currency: 'USD' }])
    expect(prices.has('3')).toBe(false)
    expect([...prices.keys()]).toEqual(['1', '2'])
  })

  it('answers nothing for a list without a passcode, without asking, and for cards that do not exist', async () => {
    const none = vi.fn()
    expect((await adapterWith(none).fetchPrices!([{ externalId: 'abc', language: 'en' }])).size).toBe(0)
    expect(none).not.toHaveBeenCalled()
    const gone = vi.fn().mockResolvedValue(json({ error: 'No card matching your query was found in the database.' }, 400))
    expect((await adapterWith(gone).fetchPrices!([{ externalId: '5', language: 'en' }])).size).toBe(0)
  })

  it('reports the rate limit and failures instead of answering with nothing', async () => {
    await expect(adapterWith(vi.fn().mockResolvedValue(new Response('', { status: 429 }))).fetchPrices!([{ externalId: '1', language: 'en' }]))
      .rejects.toMatchObject({ status: 429, code: 'upstream_rate_limited' })
    await expect(adapterWith(vi.fn().mockRejectedValue(new Error('offline'))).fetchPrices!([{ externalId: '1', language: 'en' }]))
      .rejects.toMatchObject({ status: 502, code: 'upstream_unreachable' })
  })
})

describe('YGO adapter: requests', () => {
  it('fetches a card by passcode', async () => {
    const fetchFn = vi.fn().mockResolvedValue(json(fixture))
    const card = await adapterWith(fetchFn).fetchCardById('46986414')
    expect(card?.name).toBe('Dark Magician')
    expect(requestedUrl(fetchFn).toString()).toBe('https://ygo.test/api/v7/cardinfo.php?id=46986414')
  })

  it('requests a localized card and omits the parameter for English', async () => {
    const fetchFn = vi.fn().mockResolvedValue(json(fixture))
    const card = await adapterWith(fetchFn).fetchCardById('46986414', 'de')
    expect(requestedUrl(fetchFn).searchParams.get('language')).toBe('de')
    expect(card?.language).toBe('de')

    const english = vi.fn().mockResolvedValue(json(fixture))
    await adapterWith(english).fetchCardById('46986414', 'en')
    expect(requestedUrl(english).searchParams.has('language')).toBe(false)
  })

  it('does not call the API for a malformed passcode', async () => {
    const fetchFn = vi.fn()
    expect(await adapterWith(fetchFn).fetchCardById('46986414&misc=yes')).toBeNull()
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('fetches by exact name', async () => {
    const fetchFn = vi.fn().mockResolvedValue(json(fixture))
    await adapterWith(fetchFn).fetchCardByName('Dark Magician')
    expect(requestedUrl(fetchFn).searchParams.get('name')).toBe('Dark Magician')
  })

  it('fetches by exact name with ss and ß exchanged when the typed spelling does not exist', async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(json({ error: 'No card matching your query was found in the database.' }, 400))
      .mockResolvedValueOnce(json(fixture))
    const card = await adapterWith(fetchFn).fetchCardByName('Blauäugiger weisser Drache', 'de')
    expect(card?.name).toBe('Dark Magician')
    expect(fetchFn.mock.calls.map(call => (call[0] as URL).searchParams.get('name'))).toEqual(['Blauäugiger weisser Drache', 'Blauäugiger weißer Drache'])
  })

  it('searches fuzzy by name and by passcode', async () => {
    const byName = vi.fn().mockResolvedValue(json(fixture))
    const results = await adapterWith(byName).searchCards('Dark Mag')
    expect(results).toHaveLength(1)
    expect(requestedUrl(byName).searchParams.get('fname')).toBe('Dark Mag')

    const byId = vi.fn().mockResolvedValue(json(fixture))
    await adapterWith(byId).searchCards('46986414')
    expect(requestedUrl(byId).searchParams.get('id')).toBe('46986414')
  })

  it('caps the number of search results', async () => {
    const many = { data: Array.from({ length: 80 }, (_, index) => ({ id: index + 1, name: `Card ${index}` })) }
    const results = await adapterWith(vi.fn().mockResolvedValue(json(many))).searchCards('card')
    expect(results).toHaveLength(25)
  })

  it('returns nothing for a blank search without calling the API', async () => {
    const fetchFn = vi.fn()
    expect(await adapterWith(fetchFn).searchCards('   ')).toEqual([])
    expect(fetchFn).not.toHaveBeenCalled()
  })

  // The API reports every error as HTTP 400 with {"error": "..."}; the text tells them apart.
  it.each([
    'No card matching your query was found in the database.',
    'No card matching your query was found in the database. Please see https://ygoprodeck.com/api-guide/ for syntax usage.',
    'No cards found.',
  ])('treats the 400 "%s" as an empty result', async (message) => {
    // A fresh Response per call: a body can only be read once.
    const fetchFn = vi.fn().mockImplementation(() => Promise.resolve(json({ error: message }, 400)))
    const adapter = adapterWith(fetchFn)
    expect(await adapter.fetchCardById('1234567')).toBeNull()
    expect(await adapter.searchCards('zzzz')).toEqual([])
  })

  it('does not treat other 400 errors as an empty result and passes the API message on', async () => {
    const message = 'No valid parameter set. Accepted parameters: name, fname, id, ...'
    const fetchFn = vi.fn().mockImplementation(() => Promise.resolve(json({ error: message }, 400)))
    const error = await adapterWith(fetchFn).searchCards('dark').catch((e: HttpError) => e)
    expect(error).toMatchObject({ status: 502, code: 'upstream_error' })
    expect((error as HttpError).message).toContain('status 400')
    expect((error as HttpError).message).toContain(message)
  })

  it('shortens a very long API error message', async () => {
    const fetchFn = vi.fn().mockImplementation(() => Promise.resolve(json({ error: 'x'.repeat(5000) }, 400)))
    const error = await adapterWith(fetchFn).searchCards('dark').catch((e: HttpError) => e)
    expect((error as HttpError).message.length).toBeLessThan(300)
  })

  it('handles a 400 without a JSON body or without an error text', async () => {
    for (const response of [() => new Response('<html>blocked</html>', { status: 400 }), () => json({ unexpected: true }, 400), () => json({ error: { nested: true } }, 400)]) {
      const fetchFn = vi.fn().mockImplementation(() => Promise.resolve(response()))
      expect(await adapterWith(fetchFn).fetchCardById('46986414').catch((e: HttpError) => e)).toMatchObject({ status: 502, code: 'upstream_error' })
    }
  })

  it('keeps the cause of a network failure for the logs', async () => {
    const cause = Object.assign(new Error('connect EHOSTUNREACH 104.20.45.245:443'), { code: 'EHOSTUNREACH' })
    const fetchFn = vi.fn().mockRejectedValue(new TypeError('fetch failed', { cause }))
    const error = await adapterWith(fetchFn).fetchCardById('46986414').catch((e: HttpError) => e)
    expect(error).toMatchObject({ status: 502, code: 'upstream_unreachable' })
    expect(((error as HttpError).cause as Error).cause).toBe(cause)
  })

  it('maps upstream failures to stable error codes', async () => {
    const run = (response: Response | Error) => {
      const fetchFn = response instanceof Error
        ? vi.fn().mockRejectedValue(response)
        : vi.fn().mockResolvedValue(response)
      return adapterWith(fetchFn).fetchCardById('46986414').catch((error: HttpError) => error)
    }

    expect(await run(new Response('', { status: 429 }))).toMatchObject({ status: 429, code: 'upstream_rate_limited' })
    expect(await run(new Response('boom', { status: 500 }))).toMatchObject({ status: 502, code: 'upstream_error' })
    expect(await run(json({ error: 'Some other 400' }, 400))).toMatchObject({ status: 502, code: 'upstream_error' })
    expect(await run(json({ unexpected: true }))).toMatchObject({ status: 502, code: 'upstream_invalid_response' })
    expect(await run(new TypeError('fetch failed'))).toMatchObject({ status: 502, code: 'upstream_unreachable' })
  })
})

describe('adapter registry', () => {
  const adapter = adapterWith(vi.fn() as unknown as typeof fetch)
  const registry = createRegistry([adapter])

  it('looks adapters up by game slug', () => {
    expect(registry.get('ygo')).toBe(adapter)
    expect(registry.require('ygo')).toBe(adapter)
    expect(registry.list()).toHaveLength(1)
  })

  it('rejects unknown games', () => {
    expect(registry.get('pokemon')).toBeUndefined()
    expect(() => registry.require('pokemon')).toThrow(/Unknown game/)
  })
})

// Network loss towards YGOPRODeck (decision D-14 of add-chaos-tests): a refused connection and a server that never
// answers both end as 502 `upstream_unreachable`, the latter after the timeout of 10 seconds.
describe('YGO adapter: network loss', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  const adapterFor = (network: 'offline' | 'hang') => {
    const fake = createFakeYgoServer([DARK_MAGICIAN])
    fake.network = network
    return createYgoAdapter({ baseUrl: 'https://ygo.test/api/v7/', fetchFn: fake.fetchFn })
  }

  it('reports a refused connection as unreachable', async () => {
    await expect(adapterFor('offline').searchCards('Dark Magician')).rejects.toMatchObject({ status: 502, code: 'upstream_unreachable' })
    await expect(adapterFor('offline').fetchCardById(String(DARK_MAGICIAN.id))).rejects.toMatchObject({ status: 502, code: 'upstream_unreachable' })
  })

  it('gives up on a server that does not answer after 10 seconds', async () => {
    const timeouts = shortTimeouts()
    await expect(adapterFor('hang').fetchCardById(String(DARK_MAGICIAN.id))).rejects.toMatchObject({ status: 502, code: 'upstream_unreachable' })
    expect(timeouts).toEqual([10_000])
  })
})
