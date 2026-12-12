import { expect, it } from 'vitest'
import { fixtureQuote as quote } from './fixtureClock'

const day = '2026-12-13'
const checks: [string, string, 'letter' | 'card', number, number[]][] = [
  ['RS', 'RS', 'card', 0, [5500]],
  ['RS', 'CN', 'card', 0, [14000]],
  ['RS', 'RS', 'letter', 20, [6700, 8000, 20000]],
  ['RS', 'DE', 'letter', 20, [16000, 51000]],
  ['RS', 'US', 'letter', 50, [20000, 55000]],
  ['RS', 'CN', 'letter', 50.1, [33600, 69000]],
  ['RS', 'HR', 'letter', 2000, [450000, 485000]],
  ['AL', 'AL', 'card', 0, [4000]],
  ['AL', 'MK', 'card', 0, [6000, 7000]],
  ['AL', 'GR', 'card', 0, [7000]],
  ['AL', 'IT', 'card', 0, [9000]],
  ['AL', 'CN', 'card', 0, [10000]],
  ['AL', 'AL', 'letter', 20, [7000, 13000]],
  ['AL', 'MK', 'letter', 20, [9000, 10000, 27000]],
  ['AL', 'GR', 'letter', 20, [9000, 27000]],
  ['AL', 'CN', 'letter', 101, [58000, 76000]],
  ['AL', 'US', 'letter', 101, [52000, 70000]],
  ['AL', 'AT', 'letter', 2000, [240000, 258000]],
  ['SM', 'SM', 'card', 0, [95]],
  ['SM', 'IT', 'card', 0, [130]],
  ['SM', 'FR', 'card', 0, []],
  ['SM', 'SM', 'letter', 2000, [795, 925]],
  ['SM', 'IT', 'letter', 20, [130, 600]],
  ['SM', 'IT', 'letter', 50, [290, 775]],
  ['SM', 'IT', 'letter', 51, [835]],
  ['SM', 'CN', 'letter', 20, []],
  ['FO', 'FO', 'letter', 100, [2700]],
  ['FO', 'CN', 'letter', 100, [3700]],
  ['FO', 'US', 'letter', 101, [7400]],
  ['FO', 'JP', 'letter', 251, []],
  ['FO', 'DE', 'card', 0, []],
  ['DK', 'DK', 'letter', 100, [2300, 3600]],
  ['DK', 'DE', 'letter', 100, [4600]],
  ['DK', 'DK', 'card', 0, [2300, 3600]],
  ['DK', 'CN', 'card', 0, [4600]],
  ['DK', 'CN', 'letter', 101, []],
  ['DK', 'FO', 'card', 0, []],
  ['CY', 'CY', 'card', 0, [36, 43, 231]],
  ['CY', 'GR', 'card', 0, [62, 66, 254]],
  ['CY', 'CN', 'card', 0, [70, 77, 265]],
  ['CY', 'DE', 'letter', 20.1, [70, 77, 265]],
  ['CY', 'TW', 'letter', 21, [84, 87, 275]],
  ['CY', 'CN', 'letter', 51, []],
  ['CY', 'GB', 'letter', 20, []],
  ['LV', 'LV', 'letter', 20, [235, 375, 379]],
  ['LV', 'CN', 'letter', 20, [441, 695, 734]],
  ['LV', 'JP', 'letter', 21, [536, 790, 812]],
  ['LV', 'HK', 'letter', 101, [761, 1015, 1076]],
  ['LV', 'US', 'letter', 501, [1063, 1256, 1317]],
  ['LV', 'CA', 'letter', 2000, [1664, 1700, 1918]],
  ['LV', 'LV', 'card', 0, [235]],
  ['LV', 'LT', 'card', 0, [300]],
  ['LV', 'CN', 'card', 0, [441]],
  ['LV', 'DE', 'letter', 100, [385, 639, 732]],
  ['LV', 'FR', 'letter', 1001, [1182, 1295, 1436]],
  ['IM', 'IM', 'letter', 100, [93]],
  ['IM', 'CN', 'letter', 100, [263, 966]],
  ['IM', 'FR', 'letter', 20, [263, 966]],
  ['IM', 'GB', 'letter', 100, []],
  ['IM', 'US', 'letter', 101, []],
  ['IM', 'DE', 'card', 0, []],
  ['BA', 'BA', 'card', 0, [120]],
  ['BA', 'HR', 'card', 0, [180]],
  ['BA', 'BA', 'letter', 20, [120, 360]],
  ['BA', 'ME', 'letter', 2000, [4800]],
  ['BA', 'HR', 'letter', 20, [200]],
  ['BA', 'CN', 'letter', 20, []],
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
    ['RS', 'CN', '2025-12-31'],
    ['AL', 'CN', '2026-05-03'],
    ['SM', 'IT', '2026-12-11'],
    ['FO', 'CN', '2025-12-31'],
    ['DK', 'CN', '2026-12-11'],
    ['CY', 'CN', '2026-12-11'],
    ['LV', 'CN', '2025-12-31'],
    ['IM', 'CN', '2026-08-22'],
    ['BA', 'HR', '2026-01-31'],
  ]) {
    expect(quote(from, to, 'letter', 20, before).rows).toEqual([])
    expect(quote(from, to, 'letter', 20, '2027-01-01').rows).toEqual([])
  }
})
