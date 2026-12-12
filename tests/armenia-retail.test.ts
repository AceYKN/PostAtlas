import { expect, it } from 'vitest'
import { fixtureQuote as quote } from './fixtureClock'

const day = '2026-12-13'
// HayPost: Standard only; Canada and USA differ at 501–1000 g.
// Domestic letters are independently listed in Resolution 165-N §1.
const checks: [string, string, 'letter' | 'card', number, number[]][] = [
  ['AM', 'AM', 'card', 0, [32000, 38000]],
  ['AM', 'AM', 'letter', 1, [32000, 38000]],
  ['AM', 'AM', 'letter', 100, [32000, 38000]],
  ['AM', 'AM', 'letter', 101, [50000, 56000]],
  ['AM', 'AM', 'letter', 250, [50000, 56000]],
  ['AM', 'AM', 'letter', 251, [80000, 86000]],
  ['AM', 'AM', 'letter', 500, [80000, 86000]],
  ['AM', 'AM', 'letter', 501, [135000, 141000]],
  ['AM', 'AM', 'letter', 1000, [135000, 141000]],
  ['AM', 'AM', 'letter', 1001, [195000, 201000]],
  ['AM', 'AM', 'letter', 2000, [195000, 201000]],
  ['AM', 'AM', 'letter', 2001, []],
  ['AM', 'BE', 'card', 0, [40000, 185000]],
  ['AM', 'DE', 'card', 0, [40000, 185000]],
  ['AM', 'CA', 'card', 0, [40000, 185000]],
  ['AM', 'US', 'card', 0, [40000, 185000]],
  ['AM', 'CN', 'card', 0, [40000, 185000]],
  ['AM', 'BY', 'card', 0, [40000, 185000]],
  ['AM', 'GE', 'card', 0, [40000, 185000]],
  ['AM', 'AE', 'card', 0, [40000, 185000]],
  ['AM', 'BR', 'card', 0, [40000, 185000]],
  ['AM', 'ZA', 'card', 0, [40000, 185000]],
  ['AM', 'AU', 'card', 0, [40000, 185000]],
  ['AM', 'RU', 'card', 0, [40000, 185000]],
  ['AM', 'KZ', 'letter', 1, []],
  ['AM', 'KZ', 'letter', 20, []],
  ['AM', 'KZ', 'letter', 2000, []],
  ['AM', 'KZ', 'card', 0, []],
  ['AM', 'DJ', 'letter', 1, []],
  ['AM', 'DJ', 'letter', 20, []],
  ['AM', 'DJ', 'letter', 2000, []],
  ['AM', 'DJ', 'card', 0, []],
  ['AM', 'UA', 'letter', 1, []],
  ['AM', 'UA', 'letter', 20, []],
  ['AM', 'UA', 'letter', 2000, []],
  ['AM', 'UA', 'card', 0, []],
  ['AM', 'GY', 'letter', 1, []],
  ['AM', 'GY', 'letter', 20, []],
  ['AM', 'GY', 'letter', 2000, []],
  ['AM', 'GY', 'card', 0, []],
  ['AM', 'VI', 'letter', 1, []],
  ['AM', 'VI', 'letter', 20, []],
  ['AM', 'VI', 'letter', 2000, []],
  ['AM', 'VI', 'card', 0, []],
  ['AM', 'VG', 'letter', 1, []],
  ['AM', 'VG', 'letter', 20, []],
  ['AM', 'VG', 'letter', 2000, []],
  ['AM', 'VG', 'card', 0, []],
  ['AM', 'AZ', 'letter', 1, []],
  ['AM', 'AZ', 'letter', 20, []],
  ['AM', 'AZ', 'letter', 2000, []],
  ['AM', 'AZ', 'card', 0, []],
  ['AM', 'CN', 'letter', 20, [189000, 319000]],
  ['AM', 'CN', 'letter', 20.1, [389000, 519000]],
  ['AM', 'CN', 'letter', 100, [389000, 519000]],
  ['AM', 'CN', 'letter', 101, [580000, 710000]],
  ['AM', 'JP', 'letter', 250, [580000, 710000]],
  ['AM', 'HK', 'letter', 251, [1080000, 1210000]],
  ['AM', 'TW', 'letter', 501, [1980000, 2110000]],
  ['AM', 'VN', 'letter', 1001, [3180000, 3310000]],
  ['AM', 'CN', 'letter', 2000, [3180000, 3310000]],
  ['AM', 'CN', 'letter', 2000.1, []],
  ['AM', 'CA', 'letter', 20, [189000, 319000]],
  ['AM', 'CA', 'letter', 21, [289000, 419000]],
  ['AM', 'CA', 'letter', 101, [489000, 619000]],
  ['AM', 'CA', 'letter', 500, [880000, 1010000]],
  ['AM', 'CA', 'letter', 1001, [2880000, 3010000]],
  ['AM', 'US', 'letter', 20, [189000, 319000]],
  ['AM', 'US', 'letter', 21, [289000, 419000]],
  ['AM', 'US', 'letter', 101, [489000, 619000]],
  ['AM', 'US', 'letter', 500, [880000, 1010000]],
  ['AM', 'US', 'letter', 1001, [2880000, 3010000]],
  ['AM', 'CA', 'letter', 500.1, [1380000, 1610000]],
  ['AM', 'US', 'letter', 500.1, [1380000, 1510000]],
  ['AM', 'CA', 'letter', 501, [1380000, 1610000]],
  ['AM', 'US', 'letter', 501, [1380000, 1510000]],
  ['AM', 'CA', 'letter', 999, [1380000, 1610000]],
  ['AM', 'US', 'letter', 999, [1380000, 1510000]],
  ['AM', 'CA', 'letter', 1000, [1380000, 1610000]],
  ['AM', 'US', 'letter', 1000, [1380000, 1510000]],
  ['AM', 'BE', 'letter', 101, [589000, 719000]],
  ['AM', 'IE', 'letter', 251, [989000, 1119000]],
  ['AM', 'GB', 'letter', 2000, [2880000, 3010000]],
  ['AM', 'BY', 'letter', 501, [1789000, 1919000]],
  ['AM', 'GE', 'letter', 100, [389000, 519000]],
  ['AM', 'KG', 'letter', 500, [989000, 1119000]],
  ['AM', 'AE', 'letter', 250, [680000, 810000]],
  ['AM', 'TR', 'letter', 251, [880000, 1010000]],
  ['AM', 'QA', 'letter', 1000, [1880000, 2010000]],
  ['AM', 'AR', 'letter', 101, [580000, 710000]],
  ['AM', 'BR', 'letter', 500, [980000, 1110000]],
  ['AM', 'ZA', 'letter', 501, [1610000, 1740000]],
  ['AM', 'AU', 'letter', 251, [980000, 1110000]],
  ['AM', 'NZ', 'letter', 1001, [2880000, 3010000]],
  ['AM', 'RU', 'letter', 20, [160000, 290000]],
  ['AM', 'RU', 'letter', 21, [260000, 390000]],
  ['AM', 'RU', 'letter', 250, [430000, 560000]],
  ['AM', 'RU', 'letter', 500, [720000, 850000]],
  ['AM', 'RU', 'letter', 1000, [1250000, 1380000]],
  ['AM', 'RU', 'letter', 2000, [2210000, 2340000]],
]
it('checks HayPost ordinary and registered totals by product and destination', () => {
  for (const [from, to, kind, g, prices] of checks) {
    const rows = quote(from, to, kind, g, day).rows
    expect(
      rows.map((r) => r.price),
      [from, to, kind, g].join(' '),
    ).toEqual(prices)
    if (prices.length) {
      expect(rows.map((r) => r.service)).toEqual(['plain', 'registered'])
      expect(rows.map((r) => r.extra)).toEqual([0, 0])
      if (kind === 'card') {
        expect(rows.map((r) => r.format)).toEqual(['≤ 20 g', '≤ 20 g'])
        expect(rows.every((r) => r.source === 'https://www.haypost.am/en/tariffs')).toBe(true)
      }
    }
  }
})
it('keeps the Kazakhstan column unpriced at every international threshold', () => {
  for (const g of [1, 20, 21, 100, 101, 250, 251, 500, 501, 1000, 1001, 2000]) {
    expect(quote('AM', 'KZ', 'letter', g, day)).toMatchObject({ rows: [], error: 'unpriced' })
  }
  expect(quote('AM', 'KZ', 'card', 0, day)).toMatchObject({ rows: [], error: 'unpriced' })
})
it('does not extend an Armenian observation beyond the supported interval', () => {
  for (const to of ['AM', 'CA', 'CN']) {
    expect(quote('AM', to, 'letter', 20, '2026-12-11').rows).toEqual([])
    expect(quote('AM', to, 'letter', 20, '2027-01-01').rows).toEqual([])
  }
})
