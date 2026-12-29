import { expect, it, describe } from 'vitest'
import { createHash } from 'node:crypto'
import audit from '../packages/postal-data/audit.json'
import cn from '../packages/postal-data/CN-reference.json'
import { fixtureQuote as quote, snapshotClock } from './fixtureClock'
import { tariffFor, quote as liveQuote } from '../packages/calculator'
import { revisionSchema } from '../packages/schema'
import { revisionIssue, type TariffReviewDates } from '../packages/calculator/tariffWindow'
import successors from '../packages/postal-data/revisions.json'
import { operators, origin, bands, referenceTariffs } from '../packages/calculator'
import samples from '../packages/postal-data/samples.json'
import areas from '../packages/postal-data/areas.json'
import directory from '../packages/postal-data/directory.json'
import address from '../packages/postal-data/address.json'
import { layout, formatAddress } from '../packages/address'
import { getAlpha2Codes } from 'i18n-iso-countries'

const ISO = Object.keys(getAlpha2Codes())
  .filter((c) => c !== 'XK')
  .sort()
const snapshot = '2026-12-13'
const forRelease = process.env.VERIFY_RELEASE === 'yes'
// The full catalogue includes new observations after the fixed 13 December regression cases.
const date = forRelease ? undefined : '2026-12-28'
const clock = forRelease ? new Date(process.env.VERIFY_AT ?? Date.now()) : new Date(date + 'T10:00:00Z')
it('covers each ISO area with a sourced operator or a specific special-territory disposition', () => {
  expect(ISO.length).toBeGreaterThanOrEqual(249)
  for (const dataset of [areas, directory.entries, address])
    expect(Object.keys(dataset).sort()).toEqual(ISO)
  for (const [code, item] of Object.entries(directory.entries)) {
    expect(
      item.operator || ('mode' in item && ['reserve', 'station', 'island'].includes(item.mode)),
      code,
    ).toBeTruthy()
    if ('page' in item) expect(item.page >= 1 && item.page <= 21, code).toBe(true)
    else expect(item.source, code).toMatch(/^https:\/\//)
    expect(layout(code).order, code).toContain('A')
  }
  expect(directory.entries.BA.operator.split(' / ')).toHaveLength(3)
  for (const special of ['AQ', 'BV', 'HM', 'UM'])
    expect(quote('DE', special, 'letter', 10, date).rows).toEqual([])
})
it('has at least thirty distinct pricing origins with separate cases', () => {
  expect(Object.keys(samples).length).toBeGreaterThanOrEqual(30)
  expect(Object.keys(samples).sort()).toEqual(Object.keys(operators).sort())
})
describe('Independent domestic and cross-border tariff examples', () => {
  for (const [from, legacy] of Object.entries(samples)) {
    for (const side of ['domestic', 'international'] as const)
      it(from + ' ' + side, () => {
        if (!origin(from)) throw new Error('Operator not loaded')
        const fixture = tariffFor(from, date, clock).edition.fixture ?? legacy
        const { to, service, minor, grams, reference } = fixture[side]
        expect(from === to).toBe(side === 'domestic')
        expect(reference).toMatch(/^https:\/\//)
        expect(fixture.currency).toBe(operators[from].currency)
        const row = liveQuote(from, to, 'letter', grams, date, clock).rows.find(
          (r) => r.service === service,
        )
        expect(row?.price).toBe(minor)
        expect(row?.source).toMatch(/^https:\/\//)
        expect(row?.limit).toBeGreaterThanOrEqual(grams)
        expect(bands(from, to, date, clock)).toContain(row?.limit)
      })
  }
})
// Keep both independent letter controls and replay their real public query
// path even when a document is archived or has not reached its cutover yet.
const replays: { from: string; day: string; at: Date }[] = []
for (const [from, raw] of Object.entries(successors)) {
  if (!origin(from) || (from !== 'DE' && !('rules' in operators[from])))
    throw new Error('Unknown revision origin ' + from)
  const chain = revisionSchema(from).parse(raw)
  const base = { book: operators[from], review: audit.origins[from], fixture: samples[from] }
  const issue = revisionIssue(base, chain)
  if (issue) throw new Error(from + ': ' + issue)
  for (const edition of [base, ...chain]) {
    const { book, review, fixture } = edition
    const { period }: TariffReviewDates = review
    const first = period?.effectiveFrom
    const supported = 'validFrom' in book ? book.validFrom : undefined
    const day = first ? (supported && supported > first ? supported : first) : review.date
    const at = new Date(
      Math.max(Date.parse(day + 'T10:00:00Z'), period ? Date.parse(period.observedAt) : 0),
    )
    replays.push({ from, day, at })
    it(from + ' ' + day + ' has independently replayable domestic and international prices', () => {
      expect(tariffFor(from, day, at).edition.review).toEqual(review)
      for (const route of ['domestic', 'international'] as const) {
        const { to, service, grams, minor } = fixture[route]
        expect(from === to).toBe(route === 'domestic')
        expect(fixture.currency).toBe(book.currency)
        const row = liveQuote(from, to, 'letter', grams, day, at).rows.find((r) => r.service === service)
        expect(row?.price).toBe(minor)
        expect(row?.source).toMatch(/^https:\/\//)
        expect(row?.limit).toBeGreaterThanOrEqual(grams)
        expect(bands(from, to, day, at)).toContain(row?.limit)
      }
    })
  }
}
it('verifies repeat weights, destinations, additional fees and exceptions', () => {
  const q = (a: string, b: string, g: number) =>
    quote(a, b, 'letter', g, snapshot).rows.map((r) => r.price)
  expect(q('TW', 'US', 10.001)).toEqual([2800, 9300])
  expect(q('TW', 'CN', 20)).toEqual([900, 7400])
  expect(q('SG', 'MY', 101)).toEqual([255, 615])
  expect(q('SG', 'TW', 21)).toEqual([120, 480])
  expect(q('SG', 'AU', 21)).toEqual([190, 550])
  expect(q('CN', 'CN', 101)).toEqual([520, 800, 820, 1100])
  expect(q('CN', 'DE', 20.1)).toEqual([780, 2380])
  expect(q('CN', 'TW', 20)).toEqual([150, 250, 1850])
  expect(q('US', 'CA', 2 * 28.349523125)).toEqual([235])
  expect(q('US', 'CA', 56.7)).toEqual([295])
  expect(q('HK', 'US', 20)).toEqual([])
  expect(q('HK', 'TW', 20.1)).toEqual([470, 670])
  expect(q('TW', 'NG', 20)).toEqual([])
  expect(q('US', 'HT', 20)).toEqual([])
  expect(q('GB', 'SD', 20)).toEqual([])
  const local = quote('SG', 'SG', 'letter', 20, snapshot).rows
  expect(local[1].price - local[0].price).toBe(616)
  expect(local[1].method).toBe('desk')
  expect(q('ES', 'JP', 20)).toEqual([265])
  expect(q('JE', 'GB', 20)).toEqual([140])
  const fr = quote('FR', 'US', 'letter', 20, '2027-01-01')
  const published = tariffFor('FR', '2027-01-01', snapshotClock)
  if (published.timing.kind === 'scheduled' && published.edition.fixture?.international.to === 'US')
    expect(
      fr.rows.find((r) => r.service === published.edition.fixture?.international.service)?.price,
    ).toBe(published.edition.fixture.international.minor)
  else expect(fr.rows).toEqual([])
  expect(quote('HK', 'HK', 'letter', 20, '2026-04-12').rows).toEqual([])
  expect(quote('GB', 'US', 'letter', 101, snapshot).rows).toEqual([])
})
describe('SingPost document airmail: common verified weight range', () => {
  // 2026-01 p. 3: MY 145 + 4 × 110; CN 95 + 48 × 25; US 155 + 48 × 35.
  const zones = [
    ['MY', 585, 945, 75],
    ['CN', 1295, 1655, 85],
    ['US', 1835, 2195, 85],
  ] as const
  for (const [to, air, registered, postcard] of zones) {
    it(`SG → ${to} quotes both letters through 500 g; heavier letters await clarification`, () => {
      expect(bands('SG', to, snapshot, snapshotClock).at(-1)).toBe(500)
      expect(quote('SG', to, 'letter', 500, snapshot).rows).toMatchObject([
        { service: 'air', limit: 500, price: air, extra: 0 },
        { service: 'registered', limit: 500, price: registered, extra: 360 },
      ])
      for (const g of [500.01, 501, 2000]) {
        expect(quote('SG', to, 'letter', g, snapshot)).toMatchObject({ rows: [], error: 'unpriced' })
      }
      // A stale hidden letter weight must not suppress or reprice a per-piece postcard.
      expect(quote('SG', to, 'card', 501, snapshot).rows).toMatchObject([
        { service: 'air', price: postcard, limit: null },
      ])
    })
  }
  it('keeps the separate domestic regular-mail limit and registration fee', () => {
    expect(bands('SG', 'SG', snapshot, snapshotClock)).toEqual([500])
    expect(quote('SG', 'SG', 'letter', 500, snapshot).rows).toMatchObject([
      { service: 'plain', limit: 500, price: 62, extra: 0 },
      { service: 'registered', limit: 500, price: 678, extra: 616 },
    ])
    for (const g of [500.01, 501]) {
      expect(quote('SG', 'SG', 'letter', g, snapshot)).toMatchObject({ rows: [], error: 'outside' })
    }
    expect(quote('SG', 'SG', 'card', 0, snapshot).rows).toMatchObject([
      { service: 'plain', price: 62, limit: null },
    ])
  })
})
it('checks local and international address order, no orphan delimiters', () => {
  expect(formatAddress('CN', { Z: '100000', N: '张', C: '北京', D: '东城', A: '路' }, false)).toBe(
    '100000\n北京东城\n路\n张',
  )
  expect(formatAddress('US', { N: 'A', C: 'Denver', S: 'CO', Z: '80201' }, true)).toMatch(
    /DENVER, CO 80201\nUNITED STATES/i,
  )
  expect(formatAddress('DE', { C: 'Berlin', Z: '10115' }, true)).toMatch(/10115 BERLIN\nGERMANY/i)
  expect(formatAddress('JP', { Z: '100-0001', A: '丸の内' }, false)).toBe('〒100-0001\n丸の内')
  for (const code of ISO)
    expect(formatAddress(code, { N: 'Test', A: 'Main 1' }, true)).not.toMatch(/%[A-Z]/)
})
it('keeps address punctuation only when the relevant fields are filled', () => {
  expect(formatAddress('TR', { A: 'Street 1', C: 'Ankara' }, false)).toBe('Street 1\nAnkara')
  expect(formatAddress('TR', { S: 'Ankara' }, false)).toBe('Ankara')
  expect(formatAddress('TR', { C: 'Çankaya', S: 'Ankara' }, false)).toBe('Çankaya/Ankara')
  expect(formatAddress('LU', { C: 'Luxembourg' }, true)).not.toContain('L-')
  expect(formatAddress('LU', { Z: '1234', C: 'Luxembourg' }, false)).toBe('1234 Luxembourg')
  expect(formatAddress('LU', { Z: '1234', C: 'Luxembourg' }, true)).toContain('L-1234 Luxembourg')
  expect(formatAddress('TR', { A: '12/5' }, false)).toBe('12/5')
})
it('honours CTT document bands and Canada Post destination exceptions', () => {
  const amounts = (a: string, b: string, w: number) =>
    quote(a, b, 'letter', w, snapshot).rows.map((r) => r.price)
  expect(amounts('PT', 'PT', 21)).toEqual([115, 155, 393])
  expect(amounts('PT', 'US', 50)).toEqual([320, 825])
  expect(amounts('PT', 'ES', 51)).toEqual([720])
  expect(amounts('PT', 'BR', 50)).toEqual([285, 680])
  expect(amounts('PT', 'TL', 20)).toEqual([140])
  expect(amounts('CA', 'US', 30)).toEqual([175])
  expect(amounts('CA', 'CA', 30)).toEqual([144, 1459])
  expect(amounts('CA', 'DE', 50)).toEqual([521, 3146])
})
it('distinguishes Macao surface and air routes and chargeable increments', () => {
  const prices = (b: string, g: number) => quote('MO', b, 'letter', g, snapshot).rows.map((r) => r.price)
  expect(prices('JP', 10.01)).toEqual([500, 650])
  expect(prices('HK', 401)).toEqual([3650])
  expect(prices('CN', 20)).toEqual([400, 550])
  expect(prices('TW', 20)).toEqual([400, 600])
  expect(prices('VN', 11)).toEqual([550])
  expect(prices('SG', 20)).toEqual([450, 550])
  expect(prices('MO', 1000.1)).toEqual([2950])
  expect(prices('AF', 20)).toEqual([])
  expect(quote('HK', 'MO', 'letter', 20, snapshot).rows.map((x) => x.price)).toEqual([300])
})

// Exercise the public query path, including routing, closures, add-ons and
// repeated steps. These invariants complement the independent price fixtures.
it('uses the 0.01 g Bangladesh Post calculator floor for international letters only', () => {
  const letter = (to: string, g: number) => quote('BD', to, 'letter', g, snapshot)
  for (const g of [0.001, 0.009, 0.009999]) {
    expect(letter('CN', g)).toEqual({ rows: [], error: 'outside' })
    expect(letter('BD', g).rows.map((r) => r.price)).toEqual([1000, 1500])
    expect(letter('IT', g)).toEqual({ rows: [], error: 'unpriced' })
    expect(quote('BD', 'CN', 'card', g, snapshot).rows).toEqual([])
    expect(quote('BD', 'BD', 'card', g, snapshot).rows.map((r) => r.price)).toEqual([1000])
  }
  for (const g of [0.01, 0.010001, 100])
    expect(letter('CN', g).rows.map((r) => r.price)).toEqual([24950, 34950])
  expect(letter('CN', 100.001).rows.map((r) => r.price)).toEqual([31550, 41550])
  expect(letter('CN', 0).error).toBe('invalid')
})

it('replays every priced corridor at each weight limit and just beyond it', () => {
  let corridors = 0,
    cards = 0,
    boundaries = 0
  const coverage = {
    domestic: new Map<string, Set<string>>(),
    international: new Map<string, Set<string>>(),
  }
  const record = (
    from: string,
    to: string,
    kind: 'letter' | 'postcard' | 'printed',
    rows: ReturnType<typeof liveQuote>['rows'],
  ) => {
    if (!rows.length) return
    const scope = from === to ? coverage.domestic : coverage.international
    const flags = scope.get(from) ?? new Set<string>()
    scope.set(from, flags)
    flags.add(kind)
    for (const { service, proof } of rows) {
      if (
        [
          'registered',
          'simple',
          'drop',
          'localLetterReg',
          'otherLetterReg',
          'localPrintedReg',
          'otherPrintedReg',
        ].includes(service)
      )
        flags.add('registered')
      if (proof === 'tracked') flags.add('tracked-as-labeled')
      if (service === 'air') flags.add('explicit-air')
      if (service === 'sea') flags.add('explicit-surface')
      if (String(service) === 'sal') flags.add('explicit-sal')
    }
  }
  const current = Object.keys(operators).map((from) => ({ from, day: date, at: clock }))
  for (const { from, day: date, at: instant } of [...current, ...replays]) {
    const main = instant === clock
    const quote = (a: string, b: string, kind: 'card' | 'letter', weight: number, day?: string) =>
      liveQuote(a, b, kind, weight, day, instant)
    for (const to of ISO) {
      const label = from + ' → ' + to
      function validate(rows: ReturnType<typeof quote>['rows']) {
        const seen = new Set<string>()
        let previous = 0
        for (const r of rows) {
          if (
            seen.has(r.service) ||
            r.price < previous ||
            r.price <= r.extra ||
            !Number.isSafeInteger(r.price)
          )
            throw new Error(label + ' invalid or duplicate ' + r.service + ' at ' + r.limit)
          previous = r.price
          seen.add(r.service)
        }
      }
      const postcards = quote(from, to, 'card', 0, date).rows
      validate(postcards)
      if (main && postcards.length) {
        cards++
        record(from, to, 'postcard', postcards)
      }
      if (main && from === to)
        for (const grams of bands(from, to, date, instant, 'printed'))
          record(from, to, 'printed', liveQuote(from, to, 'printed', grams, date, instant).rows)
      const limits = bands(from, to, date, instant)
      if (!limits.length) continue
      let previous = 0,
        active = false
      for (const g of limits) {
        const at = quote(from, to, 'letter', g, date).rows
        validate(at)
        // This calculator accepts the inclusive interval [0.01, first limit].
        const bdFloor = previous === 0 && from === 'BD' && to !== 'BD'
        if (bdFloor && quote(from, to, 'letter', 0.009999, date).rows.length)
          throw new Error(label + ' quotes below the Bangladesh Post minimum')
        // For BPS inland, the next published interval starts 0.1 g above the
        // previous limit. Check the gap before checking that inclusive start.
        const bbInland = from === 'BB' && to === 'BB'
        if (bbInland) {
          for (const gap of [0.000001, 0.099999]) {
            const absent = quote(from, to, 'letter', previous + gap, date)
            if (absent.rows.length || absent.error !== 'unpriced')
              throw new Error(label + ' must leave sub-tenth gaps unpriced after ' + previous)
          }
        }
        // SN and NG cover whole grams. Check fractional gaps separately.
        const wholeGrams = from === 'SN' || from === 'NG'
        if (wholeGrams) {
          for (const offset of [0.000001, 0.999999]) {
            const gap = quote(from, to, 'letter', previous + offset, date)
            if (gap.rows.length || gap.error !== 'unpriced')
              throw new Error(label + ' must leave fractional grams unpriced')
          }
        }
        const ngFloor = previous === 0 && from === 'NG' && to !== 'NG'
        if (ngFloor && quote(from, to, 'letter', 19, date).error !== 'unpriced')
          throw new Error(label + ' must leave weights below 20 g unpriced')
        const increment = wholeGrams ? 1 : bbInland ? 0.1 : 0.000001
        const start = ngFloor ? 20 : bdFloor ? 0.01 : previous + increment
        const inside = quote(from, to, 'letter', start, date).rows
        if (
          at.length !== inside.length ||
          at.some(
            (row, i) =>
              row.service !== inside[i].service ||
              row.price !== inside[i].price ||
              !row.limit ||
              row.limit < g,
          )
        )
          throw new Error(label + ' has an unlisted price boundary between ' + previous + ' and ' + g)
        if (at.length) {
          active = true
          if (main) {
            boundaries++
            record(from, to, 'letter', at)
          }
        }
        previous = g
      }
      if (main && active) corridors++
      if (quote(from, to, 'letter', previous + 0.000001, date).rows.length)
        throw new Error(label + ' quotes beyond its final band')
    }
  }
  console.log(
    'Route matrix: ' +
      corridors +
      ' letter routes, ' +
      cards +
      ' postcard routes, ' +
      boundaries +
      ' weight boundaries',
  )
  // Counts only quotes actually returned by the current calculator. In
  // particular, China Post's separate SAL reference and withdrawn routes are
  // not included, and this is not evidence of live counter acceptance.
  const official = Object.keys(operators)
  for (const [scope, records] of Object.entries(coverage)) {
    expect([...records.keys()].every((code) => official.includes(code))).toBe(true)
    for (const category of [
      'letter',
      'postcard',
      'printed',
      'registered',
      'tracked-as-labeled',
      'explicit-air',
      'explicit-surface',
      'explicit-sal',
    ]) {
      const codes = [...records].filter(([, flags]) => flags.has(category)).map(([iso]) => iso)
      console.log('Product coverage: ' + scope + '/' + category + ' · ' + codes.sort().join(','))
    }
  }
}, 60000)

describe('China Post air, SAL and surface reference tariffs', () => {
  const letter = (to: string, grams: number | null) =>
    referenceTariffs('CN', to, 'letter', grams, snapshot)?.items.map((item) => item.minor)
  const card = (to: string) =>
    referenceTariffs('CN', to, 'card', 0, snapshot)?.items.map((item) => item.minor)

  it('checks source, scope and current review without counting extra services', () => {
    expect(createHash('sha256').update(JSON.stringify(cn)).digest('hex')).toBe(
      audit.chinaReferenceDigest,
    )
    expect(referenceTariffs('CN', 'JP', 'letter', 20, date)).toMatchObject({
      published: '2019-10-29',
      source: 'https://www.chinapost.com.cn/cn/report/1910/11959-1.html',
      acceptance: 'unverified',
    })
    const air = cn.air.letters.flatMap((r) => r.to.split(' '))
    expect(new Set(air).size).toBe(120)
    expect(air).toHaveLength(120)
    for (const to of air) {
      expect(quote('CN', to, 'letter', 20, snapshot).rows).toEqual([])
      expect(quote('CN', to, 'card', 0, snapshot).rows).toEqual([])
      expect(letter(to, 20)?.at(-1)).toBeGreaterThanOrEqual(500)
      expect(card(to)?.at(-1)).toBe(500)
    }
    const letters = cn.sal.letters.flatMap((r) => r.to.split(' '))
    const cards = cn.sal.card.to.split(' ')
    const reduced = cn.surface.reduced.to.split(' ')
    for (const [list, size] of [
      [letters, 66],
      [cards, 67],
      [reduced, 27],
    ] as const) {
      expect(list).toHaveLength(size)
      expect(new Set(list).size).toBe(size)
      expect(list.every((code) => ISO.includes(code))).toBe(true)
    }
    expect(ISO.filter((to) => letter(to, 20))).toHaveLength(237)
    expect(
      ISO.filter((to) =>
        referenceTariffs('CN', to, 'letter', 20, snapshot)?.items.some((r) => r.service === 'sal'),
      ).sort(),
    ).toEqual(letters.sort())
    expect(
      ISO.filter((to) =>
        referenceTariffs('CN', to, 'card', 0, snapshot)?.items.some((r) => r.service === 'salCard'),
      ).sort(),
    ).toEqual(cards.sort())
    expect(ISO.filter((to) => letter(to, 20)?.[0] === 350).sort()).toEqual(reduced.sort())
    expect(quote('CN', 'JP', 'letter', 20, snapshot).rows.map((r) => r.price)).toEqual([500, 2100])
    expect(quote('CN', 'US', 'card', 0, snapshot).rows.map((r) => r.price)).toEqual([500])
    expect(quote('CN', 'RU', 'letter', 20, snapshot)).toEqual({ rows: [], error: 'unpriced' })
    expect(letter('RU', 20)).toEqual([400, 550, 600])
  })

  it.each([
    ['IN', [350], [390], [430], [350]],
    ['MY', [350], [390], [430], [350]],
    ['US', [400, 550], [450, 620], [500, 690], [350, 450]],
    ['AU', [350, 550], [390, 620], [430, 690], [350, 450]],
    ['JP', [350, 450], [390, 500], [430, 550], [350, 450]],
    ['CY', [400, 500], [450, 560], [500, 620], [350, 450]],
    ['BR', [400, 650], [450, 730], [500, 810], [350, 450]],
    ['PT', [400], [450], [500], [350, 450]],
    ['SH', [400, 700], [450, 930], [500, 1160], [350, 500]],
    ['UA', [400, 550, 600], [450, 620, 780], [500, 690, 960], [350, 450, 500]],
    ['KP', [400, 500], [450, 600], [500, 700], [350, 500]],
    ['AE', [400, 550], [450, 700], [500, 850], [350, 500]],
  ] as const)(
    '%s: first 20 g, each started 10 g and independent flat postcard',
    (to, first, second, third, flat) => {
      expect(letter(to, 20)).toEqual(first)
      expect(letter(to, 20.000001)).toEqual(second)
      expect(letter(to, 30)).toEqual(second)
      expect(letter(to, 30.000001)).toEqual(third)
      expect(card(to)).toEqual(flat)
    },
  )

  it('keeps unknown weight, invalid input, reference ceiling and review cutoff distinct', () => {
    expect(letter('JP', null)).toEqual([null, null])
    expect(letter('JP', 2000)).toEqual([8270, 10350])
    for (const g of [-1, 0, NaN, Infinity, 2000.000001]) expect(letter('US', g)).toBeUndefined()
    for (const to of ['CN', 'HK', 'MO', 'TW', 'AQ', 'EH', 'ZZ']) {
      expect(letter(to, 20)).toBeUndefined()
      expect(card(to)).toBeUndefined()
    }
    expect(referenceTariffs('JP', 'CN', 'letter', 20, snapshot)).toBeUndefined()
    expect(referenceTariffs('CN', 'JP', 'letter', 20, '2019-10-29')).toBeUndefined()
    const lastCheck = new Date(cn.recheck + 'T04:00:00Z')
    expect(referenceTariffs('CN', 'JP', 'card', 0, cn.recheck, lastCheck)).toBeDefined()
    const after = new Date(cn.recheck)
    after.setUTCDate(after.getUTCDate() + 1)
    expect(
      referenceTariffs('CN', 'JP', 'card', 0, after.toISOString().slice(0, 10), after),
    ).toBeUndefined()
  })
})

describe('China Post regional charges', () => {
  const prices = (to: string, grams: number, kind: 'letter' | 'card' = 'letter') =>
    Object.fromEntries(quote('CN', to, kind, grams, snapshot).rows.map((r) => [r.service, r.price]))

  it('adds regional air charges from the first gram through 2 kg', () => {
    for (const to of ['HK', 'MO', 'TW']) {
      expect(prices(to, 0, 'card')).toEqual({ sea: 350, air: 400 })
      expect(prices(to, 50)).toEqual({ sea: 280, air: 530, registered: 2130 })
      expect(prices(to, 50.01)).toEqual({ sea: 400, air: 700, registered: 2300 })
      expect(prices(to, 100.01)).toEqual({ sea: 850, air: 1400, registered: 3000 })
      expect(prices(to, 2000)).toEqual({ sea: 5580, air: 15580, registered: 17180 })
      expect(prices(to, 2000.01)).toEqual({})
      expect(bands('CN', to)).toEqual(Array.from({ length: 200 }, (_, i) => 10 * (i + 1)))
    }
  })
})

it('applies postal operators’ standard postcard schedules across regions', () => {
  const cards = (from: string, to: string) =>
    quote(from, to, 'card', 0, snapshot).rows.map((row) => row.price)
  expect(cards('CH', 'DE')).toEqual([190])
  expect(cards('CH', 'CN')).toEqual([250])
  expect(cards('NO', 'NO')).toEqual([2800])
  expect(cards('NO', 'US')).toEqual([4400])
  expect(cards('SE', 'SE')).toEqual([2200])
  expect(cards('SE', 'JP')).toEqual([4400])
  expect(cards('SI', 'SI')).toEqual([130])
  expect(cards('SI', 'DE')).toEqual([221])
  expect(cards('SK', 'SK')).toEqual([140, 190])
  expect(cards('SK', 'CZ')).toEqual([250])
  expect(cards('SK', 'DE')).toEqual([320])
  expect(cards('SK', 'AU')).toEqual([360])
  expect(cards('PL', 'PL')).toEqual([490, 580])
  expect(cards('PL', 'IL')).toEqual([1000])
  expect(cards('PL', 'MX')).toEqual([1100])
  expect(cards('PL', 'CN')).toEqual([1200])
  expect(cards('PL', 'NZ')).toEqual([1300])
  expect(cards('PL', 'RU')).toEqual([])
})

it('checks Polish letter boundaries, service exclusions and effective date', () => {
  const pl = (to: string, grams: number) =>
    quote('PL', to, 'letter', grams, snapshot)
      .rows.filter((row) => row.service !== 'registered')
      .map((row) => row.price)
  expect(pl('PL', 500)).toEqual([490, 580])
  expect(pl('PL', 501)).toEqual([])
  expect(pl('DE', 50)).toEqual([1000])
  expect(quote('PL', 'CN', 'letter', 250.01, snapshot).rows.map((r) => r.price)).toEqual([1700, 2700])
  expect(quote('PL', 'CN', 'letter', 350, snapshot).rows.map((r) => r.price)).toEqual([1700, 2700])
  expect(quote('PL', 'CN', 'letter', 350.01, snapshot).rows.map((r) => r.price)).toEqual([2700, 3300])
  expect(pl('US', 50.1)).toEqual([1450])
  expect(pl('CN', 350.01)).toEqual([2700])
  expect(pl('AU', 2000)).toEqual([15000])
  expect(pl('AU', 2001)).toEqual([])
  for (const to of ['RU', 'HT', 'IR', 'CU']) expect(pl(to, 20)).toEqual([])
  expect(quote('PL', 'CN', 'letter', 20, '2025-02-28').rows).toEqual([])
})

it('quotes Asian operator exceptions and excludes unverified surface options', () => {
  const day = '2026-12-13'
  const rows = (from: string, to: string, kind: 'letter' | 'card', grams: number) =>
    quote(from, to, kind, grams, day).rows
  expect(rows('BT', 'CN', 'card', 0).map((r) => r.price)).toEqual([3000])
  expect(rows('PK', 'CN', 'card', 0).map((r) => r.price)).toEqual([6250])
  expect(rows('LK', 'CN', 'card', 0).map((r) => [r.service, r.price])).toEqual([['air', 7000]])
  expect(rows('LK', 'CN', 'letter', 20).some((r) => r.service === 'sea' && r.price === 13000)).toBe(true)
  expect(rows('LK', 'CA', 'letter', 20).some((r) => r.service === 'sea')).toBe(false)
  expect(rows('LK', 'MV', 'letter', 20).some((r) => r.service === 'sea')).toBe(false)
})

it('uses the separate Pos Malaysia postcard tariff, independent of letter weight and mode', () => {
  for (const [to, scope, price, max] of [
    ['MY', 'domestic', 30, 20],
    ['SG', 'international', 90, 50],
    ['CN', 'international', 90, 50],
    ['GB', 'international', 90, 50],
  ] as const) {
    const rows = quote('MY', to, 'card', 170, snapshot).rows
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      service: 'plain',
      price,
      limit: null,
      original: '≤ ' + max + ' g',
      source: 'https://www.pos.com.my/send/mail/' + scope + '/postcards',
    })
    expect(rows[0].format).toContain('≤ ' + max + ' g')
  }
  const letters = (to: string, grams: number) => quote('MY', to, 'letter', grams, snapshot).rows
  expect(letters('MY', 20).map((r) => r.price)).toEqual([60, 240])
  expect(letters('MY', 21).map((r) => r.price)).toEqual([70, 250])
  expect(letters('CN', 20).map((r) => [r.service, r.price])).toEqual([
    ['sea', 470],
    ['air', 646],
  ])
  expect(letters('SG', 21).find((r) => r.service === 'air')?.price).toBe(666)
  expect(letters('CN', 21).find((r) => r.service === 'air')?.price).toBe(884)
  expect(letters('GB', 21).find((r) => r.service === 'air')?.price).toBe(1088)
  expect(letters('CN', 151).map((r) => r.service)).toEqual(['sea'])
  expect(letters('CN', 20).find((r) => r.service === 'air')?.source).toBe(
    'https://www.pos.com.my/send/mail/international/air-mail',
  )
})

it('uses the official five Correios international groups without guessing ambiguous areas', () => {
  const rates = (to: string, kind: 'letter' | 'card', g: number) =>
    quote('BR', to, kind, g, '2026-12-13').rows.map((r) => r.price)
  expect(rates('BR', 'letter', 20)).toEqual([265, 1075])
  expect(rates('BR', 'letter', 20.01)).toEqual([370, 1180])
  expect(rates('BR', 'letter', 500.01)).toEqual([])
  expect(rates('AR', 'card', 0)).toEqual([650])
  expect(rates('CL', 'card', 0)).toEqual([675])
  expect(rates('US', 'card', 0)).toEqual([745])
  expect(rates('FR', 'card', 0)).toEqual([895])
  expect(rates('CN', 'card', 0)).toEqual([955])
  expect(rates('CN', 'letter', 20.01)).toEqual([1765])
  expect(rates('CN', 'letter', 2000.01)).toEqual([])
  expect(rates('PT', 'letter', 20)).toEqual([])
})
