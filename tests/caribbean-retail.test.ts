import { expect, it } from 'vitest'
import { fixtureQuote as quote } from './fixtureClock'

const day = '2026-12-13'
const checks: [string, string, 'letter' | 'card', number, number[]][] = [
  ['GY', 'GY', 'card', 0, [8000]],
  ['GY', 'TT', 'card', 0, [8000]],
  ['GY', 'GB', 'card', 0, [10000]],
  ['GY', 'CN', 'card', 0, [12000]],
  ['GY', 'GY', 'letter', 21, [12000]],
  ['GY', 'JM', 'letter', 20, [13000]],
  ['GY', 'US', 'letter', 100, [34000]],
  ['GY', 'GB', 'letter', 101, [80000]],
  ['GY', 'CN', 'letter', 500, [199000]],
  ['GY', 'DE', 'letter', 501, [300000]],
  ['GY', 'AU', 'letter', 20, []],
  ['GY', 'CN', 'letter', 1001, []],
  ['JM', 'JM', 'card', 0, [5000]],
  ['JM', 'CN', 'card', 0, [10000]],
  ['JM', 'DE', 'card', 0, [10000]],
  ['JM', 'JM', 'letter', 230, [6000, 18000]],
  ['JM', 'JM', 'letter', 231, [12000, 24000]],
  ['JM', 'JM', 'letter', 451, [20000, 32000]],
  ['JM', 'CA', 'letter', 15, [12000, 24000]],
  ['JM', 'GB', 'letter', 15.1, [28000, 40000]],
  ['JM', 'CY', 'letter', 20, [36000, 48000]],
  ['JM', 'CN', 'letter', 1995, [2394000, 2406000]],
  ['JM', 'CN', 'letter', 1996, []],
  ['JM', 'US', 'letter', 20, []],
  ['GI', 'GI', 'card', 0, []],
  ['GI', 'ES', 'card', 0, []],
  ['GI', 'GB', 'card', 0, [90]],
  ['GI', 'FR', 'card', 0, [100]],
  ['GI', 'GI', 'letter', 50, [30, 330]],
  ['GI', 'ES', 'letter', 50, [60, 460]],
  ['GI', 'GB', 'letter', 20, [90, 490]],
  ['GI', 'FR', 'letter', 20, [100, 500]],
  ['GI', 'CN', 'letter', 10, [115, 515]],
  ['GI', 'CN', 'letter', 11, []],
  ['GI', 'CH', 'letter', 20, []],
]
it('checks European single-piece prices, card exceptions, zones, dimensions and posted registration totals', () => {
  for (const [from, to, kind, g, prices] of checks) {
    expect(
      quote(from, to, kind, g, day).rows.map((r) => r.price),
      [from, to, kind, g].join(' '),
    ).toEqual(prices)
  }
})

it('does not reuse a new European tariff before its supported window or next year', () => {
  for (const [from, to, before] of [
    ['GY', 'CN', '2026-12-11'],
    ['JM', 'CN', '2010-03-07'],
    ['GI', 'GB', '2020-05-31'],
  ]) {
    expect(quote(from, to, 'letter', 20, before).rows).toEqual([])
    expect(quote(from, to, 'letter', 20, '2027-01-01').rows).toEqual([])
  }
})
