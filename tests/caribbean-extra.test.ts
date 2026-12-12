import { expect, it } from 'vitest'
import { fixtureQuote as quote } from './fixtureClock'

const day = '2026-12-13'
const checks: [string, string, 'letter' | 'card', number, number[]][] = [
  ['DO', 'DO', 'letter', 1, [2500, 3500]],
  ['DO', 'DO', 'letter', 20, [2500, 3500]],
  ['DO', 'DO', 'letter', 50, [2500, 3500]],
  ['DO', 'DO', 'letter', 50.1, []],
  ['DO', 'US', 'letter', 20, [16000, 26000]],
  ['DO', 'CA', 'letter', 1, [16000, 26000]],
  ['DO', 'BR', 'letter', 20, [16000, 26000]],
  ['DO', 'DE', 'letter', 20, [17500, 27500]],
  ['DO', 'ES', 'letter', 20, [17500, 27500]],
  ['DO', 'CN', 'letter', 20, [20000, 30000]],
  ['DO', 'AU', 'letter', 20, [20000, 30000]],
  ['DO', 'CN', 'letter', 20.1, []],
  ['DO', 'GB', 'letter', 21, []],
  ['DO', 'US', 'letter', 50, []],
  ['DO', 'PR', 'letter', 20, []],
  ['DO', 'DO', 'card', 0, []],
  ['DO', 'CN', 'card', 0, []],
  ['DO', 'ES', 'card', 0, []],
]
it('checks INPOSDOM certified local prices and region-specific international totals', () => {
  for (const [from, to, kind, g, prices] of checks) {
    expect(
      quote(from, to, kind, g, day).rows.map((r) => r.price),
      [from, to, kind, g].join(' '),
    ).toEqual(prices)
  }
})

it('does not reuse the Dominican Republic tariff before its supported window or next year', () => {
  for (const [from, to, before] of [['DO', 'US', '2026-12-11']]) {
    expect(quote(from, to, 'letter', 20, before).rows).toEqual([])
    expect(quote(from, to, 'letter', 20, '2027-01-01').rows).toEqual([])
  }
})
