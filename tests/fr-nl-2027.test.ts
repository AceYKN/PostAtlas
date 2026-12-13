import { createHash } from 'node:crypto'
import { expect, it } from 'vitest'
import { rateBook } from '../packages/schema'
import { standardQuote, books } from '../packages/calculator/standard'
import { tariffWindow } from '../packages/calculator/tariffWindow'
import revisions from '../packages/postal-data/revisions.json'
import audit from '../packages/postal-data/audit.json'

const first = Date.parse('2026-12-31T23:00:00.000Z') // 00:00 in Paris and Amsterdam
const before = new Date(first - 1)
const start = new Date(first)
const issued = '2027-01-01'

for (const origin of ['FR', 'NL'] as const) {
  const candidate = revisions[origin].find((r) => r.review.period.effectiveFrom === issued)!
  const { fixture, review } = candidate
  const book = rateBook.parse(candidate.book)
  it(origin + ': checks recorded sample data against the January 2027 source and dates', () => {
    expect(book.code).toBe(origin)
    expect(book.zone).toBe(books[origin].zone)
    expect(book.currency).toBe('EUR')
    expect(fixture.currency).toBe('EUR')
    const payload = [candidate.book, fixture, review.date, review.recheck, review.period]
    expect(createHash('sha256').update(JSON.stringify(payload)).digest('hex')).toBe(review.digest)
    for (const sample of [fixture.domestic, fixture.international]) {
      const result = standardQuote(book, sample.to, 'letter', sample.grams)
      expect(result.rows.find((r) => r.service === sample.service)?.price).toBe(sample.minor)
      expect(sample.reference).toMatch(/^https:\/\//)
    }
  })
  it(
    origin +
      ': 2027 prices stay inactive until origin midnight, with an internal check rather than an invented end',
    () => {
      expect(tariffWindow(book, review, before)).toMatchObject({ reason: 'not-yet-effective' })
      expect(tariffWindow(book, review, before, issued)).toMatchObject({
        kind: 'scheduled',
        basis: 'published',
      })
      expect(tariffWindow(book, review, start)).toMatchObject({ kind: 'current', postingDay: issued })
      expect(tariffWindow(book, review, new Date(first + 1)).kind).toBe('current')
      expect(tariffWindow(book, review, new Date(first + 86400000), '2026-12-31')).toMatchObject({
        reason: 'not-yet-effective',
      })
      expect(tariffWindow(book, review, new Date(first + 86400000), issued).kind).toBe('historical')
      expect(tariffWindow(books[origin], audit.origins[origin], before).kind).toBe('current')
      expect(tariffWindow(books[origin], audit.origins[origin], start).kind).toBe('unavailable')
      expect(review.period).not.toHaveProperty('effectiveThrough')
      expect(book.expiry).toBeUndefined()
      const reviewEnd = Date.parse(review.recheck + 'T23:00:00.000Z')
      expect(tariffWindow(book, review, new Date(reviewEnd - 1)).kind).toBe('current')
      expect(tariffWindow(book, review, new Date(reviewEnd))).toMatchObject({
        reason: 'recheck-required',
      })
    },
  )
  it(origin + ': first-band postcards, with no hidden card weight, and destination exceptions', () => {
    const [home, foreign] = origin === 'FR' ? [167, 245] : [152, 230]
    for (const [to, price] of [
      [origin, home],
      ['US', foreign],
    ] as const) {
      const { rows } = standardQuote(book, to, 'card', 0)
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({ service: 'plain', price, extra: 0, limit: null })
      expect(rows[0].format).toContain('≤ 20 g')
    }
    for (const to of origin === 'FR' ? ['AD', 'MC', 'AQ', 'GF'] : ['AQ', 'BQ']) {
      for (const kind of ['card', 'letter'] as const)
        expect(standardQuote(book, to, kind, 20)).toEqual({ rows: [], error: 'unpriced' })
    }
  })
}

// Independently read the 2027 columns, not prices computed from the candidate.
// FR: Lettre verte, Lettre internationale, Lettre suivie internationale, in that order.
// NL: PostNL pp. 4 and 7; p. 30 splits XL and the 50–350 g stamp despite the matching rates.
const french = [20, 100, 250, 500, 1000, 2000]
const cases = [
  ['FR', 'FR', french, [[167], [334], [576], [798], [1013], [1226]]],
  [
    'FR',
    'US',
    french,
    [
      [245, 525],
      [525, 805],
      [1255, 1535],
      [1800, 2080],
      [3170, 3450],
      [4400, 4680],
    ],
  ],
  ['NL', 'NL', [20, 50, 350, 2000], [[152], [304], [450], [450]]],
  ['NL', 'US', [20, 50, 100, 350, 2000], [[230], [460], [690], [920], [1150]]],
] as const
for (const [from, to, weights, prices] of cases) {
  it(from + ' → ' + to + ': checks every boundary and the first fraction above it', () => {
    const book = rateBook.parse(
      revisions[from].find((r) => r.review.period.effectiveFrom === issued)!.book,
    )
    const method = from === 'FR' && to !== from ? 'branch' : 'box'
    const quote = (grams: number) => standardQuote(book, to, 'letter', grams)
    for (const [i, max] of weights.entries()) {
      const previous = i === 0 ? 0 : weights[i - 1]
      for (const grams of [previous + 0.001, max]) {
        const { rows } = quote(grams)
        expect(rows.map((r) => r.price)).toEqual(prices[i])
        expect(rows.map((r) => r.service)).toEqual(
          prices[i].length === 2 ? ['plain', 'tracked'] : ['plain'],
        )
        expect(rows.every((r) => r.limit === max && r.method === method && r.extra === 0)).toBe(true)
      }
    }
    expect(quote(2000.001)).toEqual({ rows: [], error: 'outside' })
    if (from === 'NL' && to === 'US')
      expect(weights.map((g) => quote(g).rows[0].price)).toEqual([1, 2, 3, 4, 5].map((n) => 230 * n))
  })
}
