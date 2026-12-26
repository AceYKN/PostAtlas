import { createHash } from 'node:crypto'
import { expect, it } from 'vitest'
import { quote } from '../packages/calculator'
import { standardQuote } from '../packages/calculator/standard'
import { rateBook } from '../packages/schema'
import revisions from '../packages/postal-data/revisions.json'

const before = new Date('2026-12-31T22:59:59.999Z')
const after = new Date(+before + 1)
const li = rateBook.parse(revisions.LI[0].book)
const pl = rateBook.parse(revisions.PL[0].book)
const prices = (book: typeof li, to: string, g: number) =>
  standardQuote(book, to, 'letter', g).rows.map((r) => r.price)

it('binds each audited 2027 edition to its source and switches at local midnight', () => {
  for (const code of ['LI', 'PL'] as const) {
    const { book, fixture, review } = revisions[code][0]
    expect(review.digest).toBe(
      createHash('sha256')
        .update(JSON.stringify([book, fixture, review.date, review.recheck, review.period]))
        .digest('hex'),
    )
    for (const f of [fixture.domestic, fixture.international]) {
      const q = (at: Date, day?: string) => quote(code, f.to, 'letter', f.grams, day, at)
      expect(q(before).timing?.kind).toBe('current')
      expect(q(before, '2027-01-01').timing?.kind).toBe('scheduled')
      expect(q(after).timing?.kind).toBe('current')
      expect(q(after).rows.find((r) => r.service === f.service)?.price).toBe(f.minor)
      expect(q(new Date('2027-01-25T23:00:00Z')).timing).toMatchObject({ reason: 'recheck-required' })
    }
  }
})

it('LI uses new 50g domestic split, 5mm international standard and fixed registration', () => {
  for (const g of [1, 50]) expect(prices(li, 'LI', g)).toEqual([110, 140, 700])
  for (const g of [50.001, 500]) expect(prices(li, 'LI', g)).toEqual([135, 170, 700])
  expect(standardQuote(li, 'LI', 'letter', 500.001).error).toBe('unpriced')
  for (const [to, expected] of [
    ['DE', [200, 320, 450]],
    ['CN', [260, 430, 570]],
  ] as const) {
    for (const [i, max] of [20, 50, 100].entries()) {
      for (const g of [max, ([20, 50, 100][i - 1] ?? 0) + 0.001])
        expect(prices(li, to, g)).toEqual([expected[i], expected[i] + 680])
    }
    expect(standardQuote(li, to, 'letter', 100.001).error).toBe('unpriced')
    expect(standardQuote(li, to, 'letter', 20).rows.every((r) => r.format.includes('5 mm'))).toBe(true)
  }
  expect(standardQuote(li, 'CH', 'letter', 20).error).toBe('unpriced')
})

it('PL retains zone rates but caps documents and registration at 1000g', () => {
  expect(prices(pl, 'PL', 500)).toEqual([490, 580, 780])
  expect(standardQuote(pl, 'PL', 'letter', 500.001).error).toBe('unpriced')
  const weights = [50, 100, 350, 500, 1000]
  for (const [to, plain, reg] of [
    ['DE', [1000, 1350, 1500, 1850, 3300], [2200, 2400, 2600, 2800, 3800]],
    ['US', [1100, 1450, 1600, 2250, 4100], [2300, 2500, 2700, 2900, 4700]],
    ['CN', [1200, 1550, 1700, 2700, 4800], [2300, 2500, 2700, 3300, 5400]],
    ['AU', [1300, 1650, 1800, 3750, 7100], [2300, 2500, 2700, 4400, 7700]],
  ] as const) {
    for (const [i, max] of weights.entries()) {
      for (const g of [max, (weights[i - 1] ?? 0) + 0.001])
        expect(prices(pl, to, g)).toEqual([plain[i], reg[i]])
    }
    expect(standardQuote(pl, to, 'letter', 1000.001).error).toBe('outside')
    expect(standardQuote(pl, to, 'card', 0).rows.map((r) => r.price)).toEqual([plain[0]])
  }
})
