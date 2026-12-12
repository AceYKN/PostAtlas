import { expect, it } from 'vitest'
import { fixtureQuote as quote } from './fixtureClock'

const day = '2026-12-13'
const checks: [string, string, 'letter' | 'card', number, number[]][] = [
  ['PL', 'PL', 'card', 0, [490, 580]],
  ['PL', 'DE', 'card', 0, [1000]],
  ['PL', 'US', 'card', 0, [1100]],
  ['PL', 'CN', 'card', 0, [1200]],
  ['PL', 'AU', 'card', 0, [1300]],
  ['PL', 'CN', 'letter', 50, [1200, 2300]],
  ['PL', 'CN', 'letter', 50.01, [1550, 2500]],
  ['PL', 'AU', 'letter', 2000, [15000, 15230]],
  ['PL', 'PL', 'letter', 501, []],
  ['PL', 'DE', 'letter', 1000.5, [6000, 6420]],
  ['HU', 'HU', 'card', 0, [30500, 44000]],
  ['HU', 'GB', 'card', 0, [115500, 144000]],
  ['HU', 'CN', 'card', 0, [133500, 157500]],
  ['HU', 'CN', 'letter', 50, [133500, 157500, 451500]],
  ['HU', 'US', 'letter', 51, [442000, 460500, 754500]],
  ['HU', 'TR', 'letter', 501, [1224000, 1346000, 1640000]],
  ['HU', 'HU', 'letter', 20, [30500, 44000, 121000]],
  ['RO', 'RO', 'card', 0, [300]],
  ['RO', 'CN', 'card', 0, [1000]],
  ['RO', 'RO', 'letter', 101, [600, 750, 950]],
  ['RO', 'CN', 'letter', 20, [1600, 3200]],
  ['RO', 'US', 'letter', 501, [5900, 7500]],
  ['ME', 'ME', 'card', 0, [50]],
  ['ME', 'CN', 'card', 0, [100]],
  ['ME', 'HR', 'letter', 50, [175, 450]],
  ['ME', 'IT', 'letter', 50, [185, 460]],
  ['ME', 'CN', 'letter', 50, [195, 470]],
  ['ME', 'AU', 'letter', 50, [200, 475]],
  ['ME', 'US', 'letter', 1001, [2470, 2745]],
  ['HR', 'HR', 'card', 0, [72]],
  ['HR', 'CN', 'card', 0, [170]],
  ['HR', 'HR', 'letter', 50, [90, 100, 240]],
  ['HR', 'HR', 'letter', 51, [100, 152, 248]],
  ['HR', 'CN', 'letter', 20, [170, 220, 540]],
  ['HR', 'DE', 'letter', 1001, [1480, 1568, 2100]],
  ['LI', 'LI', 'letter', 101, [140, 170, 680]],
  ['LI', 'DE', 'letter', 20, [190, 840]],
  ['LI', 'CN', 'letter', 20.1, [420, 1070]],
  ['LI', 'JP', 'letter', 100, [550, 1200]],
  ['LI', 'CH', 'letter', 20, []],
  ['LI', 'CN', 'card', 0, []],
  ['MC', 'FR', 'letter', 20, [152, 611]],
  ['MC', 'FR', 'letter', 21, [310, 698]],
  ['MC', 'CN', 'letter', 20, [225, 720]],
  ['MC', 'CN', 'letter', 501, [3170, 3665]],
  ['MC', 'GP', 'letter', 20, []],
  ['MC', 'AD', 'letter', 20, []],
  ['MC', 'FR', 'card', 0, []],
  ['LT', 'LT', 'card', 0, [165]],
  ['LT', 'CN', 'card', 0, [190]],
  ['LT', 'US', 'card', 0, [240]],
  ['LT', 'DE', 'card', 0, [230]],
  ['LT', 'LT', 'letter', 51, [195, 400]],
  ['LT', 'CN', 'letter', 20, [190, 485]],
  ['LT', 'CN', 'letter', 21, [195, 530]],
  ['LT', 'CN', 'letter', 500, [535, 840]],
  ['LT', 'CN', 'letter', 501, []],
  ['LT', 'AU', 'letter', 70, [415, 705]],
  ['LT', 'TW', 'letter', 100, [340, 630]],
  ['LT', 'DE', 'letter', 500, [425, 750]],
  ['LT', 'LV', 'letter', 20, [235, 600]],
  ['MD', 'MD', 'card', 0, [500]],
  ['MD', 'RO', 'card', 0, [1200]],
  ['MD', 'CN', 'card', 0, [1400]],
  ['MD', 'DE', 'letter', 51, [3000, 8000]],
  ['MD', 'US', 'letter', 751, [31000, 36000]],
  ['MD', 'IS', 'letter', 20, [1400, 6400]],
  ['MD', 'CN', 'letter', 2000, [63500, 68500]],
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
    ['PL', 'CN', '2025-02-28'],
    ['HU', 'CN', '2026-08-02'],
    ['RO', 'CN', '2026-02-28'],
    ['ME', 'CN', '2026-12-11'],
    ['HR', 'CN', '2026-12-03'],
    ['LI', 'CN', '2026-12-11'],
    ['MC', 'CN', '2025-12-31'],
    ['LT', 'CN', '2026-07-12'],
    ['MD', 'CN', '2024-04-14'],
  ]) {
    expect(quote(from, to, 'letter', 20, before).rows).toEqual([])
    expect(quote(from, to, 'letter', 20, '2027-01-01').rows).toEqual([])
  }
})
