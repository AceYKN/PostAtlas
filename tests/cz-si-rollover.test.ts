import { createHash } from 'node:crypto'
import { expect, it } from 'vitest'
import { quote } from '../packages/calculator'
import { standardQuote } from '../packages/calculator/standard'
import { rateBook } from '../packages/schema'
import revisions from '../packages/postal-data/revisions.json'

const before = new Date('2026-12-31T22:59:59.999Z')
const after = new Date(+before + 1)
for (const code of ['CZ', 'SI'] as const) {
  it(code + ' switches source and fixtures at origin midnight, not the observation or UTC day', () => {
    const { book, fixture, review } = revisions[code][0]
    expect(review.digest).toBe(
      createHash('sha256')
        .update(JSON.stringify([book, fixture, review.date, review.recheck, review.period]))
        .digest('hex'),
    )
    for (const f of [fixture.domestic, fixture.international]) {
      const q = (at: Date, day?: string) => quote(code, f.to, 'letter', f.grams, day, at)
      expect(q(before).timing).toMatchObject({ kind: 'current', postingDay: '2026-12-31' })
      expect(q(before).rows[0]?.source).not.toBe(q(after).rows[0]?.source)
      expect(q(before, '2027-01-01').timing?.kind).toBe('scheduled')
      expect(q(before, '2027-01-01').rows).toEqual(q(after).rows)
      expect(q(after).timing).toMatchObject({ kind: 'current', postingDay: '2027-01-01' })
      expect(q(after).rows.find((r) => r.service === f.service)?.price).toBe(f.minor)
      expect(q(after, '2026-12-31').rows).toEqual(q(before).rows)
      expect(q(new Date('2027-01-27T22:59:59.999Z')).timing?.kind).toBe('current')
      expect(q(new Date('2027-01-27T23:00:00Z')).timing).toMatchObject({ reason: 'recheck-required' })
    }
  })
}
it('CZ retains the standard domestic and regional document 50 g bracket, with no contract pricing', () => {
  const book = rateBook.parse(revisions.CZ[0].book)
  for (const [to, prices] of [
    ['CZ', [3100, 3600]],
    ['DE', [4800]],
    ['GB', [4800]],
    ['CN', [5400]],
  ] as const) {
    for (const g of [0.001, 49.999, 50])
      expect(standardQuote(book, to, 'letter', g).rows.map((r) => r.price)).toEqual(prices)
    expect(standardQuote(book, to, 'letter', 50.001).error).toBe('unpriced')
    expect(standardQuote(book, to, 'card', 0).rows).toEqual([])
  }
  expect(standardQuote(book, 'ZZ', 'letter', 10).rows).toEqual([])
})
it('SI preserves the separate ordinary document and postcard products and every bounded tier', () => {
  const book = rateBook.parse(revisions.SI[0].book)
  for (const [to, bands, postcard] of [
    [
      'SI',
      [
        [50, 141],
        [100, 167],
      ],
      141,
    ],
    [
      'DE',
      [
        [50, 234],
        [100, 315],
        [350, 509],
      ],
      234,
    ],
    [
      'CN',
      [
        [50, 234],
        [100, 315],
        [350, 509],
      ],
      234,
    ],
  ] as const) {
    let low = 0
    for (const [high, price] of bands) {
      for (const g of [low + 0.001, high]) {
        expect(standardQuote(book, to, 'letter', g).rows).toMatchObject([
          { price, limit: high, extra: 0 },
        ])
      }
      low = high
    }
    expect(standardQuote(book, to, 'letter', low + 0.001).error).toBe('unpriced')
    expect(standardQuote(book, to, 'card', 0).rows).toMatchObject([
      { price: postcard, format: expect.stringContaining('≤ 20 g') },
    ])
  }
  expect(standardQuote(book, 'ZZ', 'letter', 20).rows).toEqual([])
})
