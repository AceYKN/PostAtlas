import { expect, it } from 'vitest'
import { fixtureQuote as quote } from './fixtureClock'

const day = '2026-12-13'
const base = 'https://www.maltapost.com/file.aspx?f='
// MaltaPost retail totals. The AR column is a different product.
// 62171: Madeira and the Canary Islands use different letter zones from PT/ES.
const checks: [string, string, 'letter' | 'card', number, number[]][] = [
  ['MT', 'MT', 'letter', 1, [45, 385]],
  ['MT', 'MT', 'letter', 50, [45, 385]],
  ['MT', 'MT', 'letter', 50.01, [65, 405]],
  ['MT', 'MT', 'letter', 100, [65, 405]],
  ['MT', 'MT', 'letter', 100.01, [85, 425]],
  ['MT', 'MT', 'letter', 150, [85, 425]],
  ['MT', 'MT', 'letter', 150.01, [300, 640]],
  ['MT', 'MT', 'letter', 250, [300, 640]],
  ['MT', 'MT', 'letter', 250.01, [450, 790]],
  ['MT', 'MT', 'letter', 500, [450, 790]],
  ['MT', 'MT', 'letter', 500.01, [550, 890]],
  ['MT', 'MT', 'letter', 750, [550, 890]],
  ['MT', 'MT', 'letter', 750.01, [750, 1090]],
  ['MT', 'MT', 'letter', 1000, [750, 1090]],
  ['MT', 'MT', 'letter', 1000.01, [900, 1240]],
  ['MT', 'MT', 'letter', 2000, [900, 1240]],
  ['MT', 'MT', 'letter', 2000.01, []],
  ['MT', 'MT', 'card', 0, []],
  ['MT', 'DE', 'card', 0, [150]],
  ['MT', 'DE', 'letter', 20, [191, 939]],
  ['MT', 'DE', 'letter', 2000.01, []],
  ['MT', 'KZ', 'card', 0, [150]],
  ['MT', 'KZ', 'letter', 20, [191, 939]],
  ['MT', 'KZ', 'letter', 2000.01, []],
  ['MT', 'US', 'card', 0, [150]],
  ['MT', 'US', 'letter', 20, [191, 939]],
  ['MT', 'US', 'letter', 2000.01, []],
  ['MT', 'CN', 'card', 0, [150]],
  ['MT', 'CN', 'letter', 20, [191, 939]],
  ['MT', 'CN', 'letter', 2000.01, []],
  ['MT', 'JP', 'card', 0, [150]],
  ['MT', 'JP', 'letter', 20, [191, 939]],
  ['MT', 'JP', 'letter', 2000.01, []],
  ['MT', 'DE', 'letter', 20.01, [191, 939]],
  ['MT', 'DE', 'letter', 30, [191, 939]],
  ['MT', 'DE', 'letter', 30.01, [221, 969]],
  ['MT', 'DE', 'letter', 40, [221, 969]],
  ['MT', 'DE', 'letter', 1000, [1631, 2379]],
  ['MT', 'DE', 'letter', 1000.01, [1661]],
  ['MT', 'DE', 'letter', 2000, [2902]],
  ['MT', 'KZ', 'letter', 20.01, [221, 969]],
  ['MT', 'KZ', 'letter', 30, [221, 969]],
  ['MT', 'KZ', 'letter', 30.01, [221, 969]],
  ['MT', 'KZ', 'letter', 40, [221, 969]],
  ['MT', 'KZ', 'letter', 1000, [1661, 2409]],
  ['MT', 'KZ', 'letter', 1000.01, [1691]],
  ['MT', 'KZ', 'letter', 2000, [2902]],
  ['MT', 'US', 'letter', 20.01, [231, 979]],
  ['MT', 'US', 'letter', 30, [231, 979]],
  ['MT', 'US', 'letter', 30.01, [231, 979]],
  ['MT', 'US', 'letter', 40, [231, 979]],
  ['MT', 'US', 'letter', 1000, [2151, 2899]],
  ['MT', 'US', 'letter', 1000.01, [2191]],
  ['MT', 'US', 'letter', 2000, [3902]],
  ['MT', 'CN', 'letter', 20.01, [240, 988]],
  ['MT', 'CN', 'letter', 30, [240, 988]],
  ['MT', 'CN', 'letter', 30.01, [240, 988]],
  ['MT', 'CN', 'letter', 40, [240, 988]],
  ['MT', 'CN', 'letter', 1000, [2592, 3340]],
  ['MT', 'CN', 'letter', 1000.01, [2641]],
  ['MT', 'CN', 'letter', 2000, [4802]],
  ['MT', 'JP', 'letter', 20.01, [259, 1007]],
  ['MT', 'JP', 'letter', 30, [259, 1007]],
  ['MT', 'JP', 'letter', 30.01, [259, 1007]],
  ['MT', 'JP', 'letter', 40, [259, 1007]],
  ['MT', 'JP', 'letter', 1000, [3523, 4271]],
  ['MT', 'JP', 'letter', 1000.01, [3591]],
  ['MT', 'JP', 'letter', 2000, [6702]],
  ['MT', 'GB', 'letter', 30, [191, 939]],
  ['MT', 'JE', 'letter', 30, [191, 939]],
  ['MT', 'IT', 'letter', 30, [191, 939]],
  ['MT', 'AM', 'letter', 30, [191, 939]],
  ['MT', 'AZ', 'letter', 30, [191, 939]],
  ['MT', 'GL', 'letter', 30, [191, 939]],
  ['MT', 'EG', 'letter', 30, [221, 969]],
  ['MT', 'MA', 'letter', 30, [221, 969]],
  ['MT', 'DZ', 'letter', 30, [221, 969]],
  ['MT', 'TN', 'letter', 30, [221, 969]],
  ['MT', 'IN', 'letter', 30, [231, 979]],
  ['MT', 'CA', 'letter', 30, [231, 979]],
  ['MT', 'PR', 'letter', 30, [231, 979]],
  ['MT', 'MX', 'letter', 30, [231, 979]],
  ['MT', 'JM', 'letter', 30, [231, 979]],
  ['MT', 'ZA', 'letter', 30, [231, 979]],
  ['MT', 'TW', 'letter', 30, [240, 988]],
  ['MT', 'MO', 'letter', 30, [240, 988]],
  ['MT', 'HK', 'letter', 30, [240, 988]],
  ['MT', 'SG', 'letter', 30, [240, 988]],
  ['MT', 'BR', 'letter', 30, [240, 988]],
  ['MT', 'AU', 'letter', 30, [240, 988]],
  ['MT', 'TH', 'letter', 30, [240, 988]],
  ['MT', 'NZ', 'letter', 30, [259, 1007]],
  ['MT', 'PH', 'letter', 30, [259, 1007]],
  ['MT', 'KR', 'letter', 30, [259, 1007]],
  ['MT', 'FJ', 'letter', 30, [259, 1007]],
  ['MT', 'ES', 'letter', 20, []],
  ['MT', 'ES', 'card', 0, []],
  ['MT', 'PT', 'letter', 20, []],
  ['MT', 'PT', 'card', 0, []],
  ['MT', 'RU', 'letter', 20, []],
  ['MT', 'RU', 'card', 0, []],
  ['MT', 'CG', 'letter', 20, []],
  ['MT', 'CG', 'card', 0, []],
  ['MT', 'CD', 'letter', 20, []],
  ['MT', 'CD', 'card', 0, []],
  ['MT', 'GS', 'letter', 20, []],
  ['MT', 'GS', 'card', 0, []],
  ['MT', 'TF', 'letter', 20, []],
  ['MT', 'TF', 'card', 0, []],
  ['MT', 'AQ', 'letter', 20, []],
  ['MT', 'AQ', 'card', 0, []],
  ['MT', 'PS', 'letter', 20, []],
  ['MT', 'PS', 'card', 0, []],
  ['MT', 'SS', 'letter', 20, []],
  ['MT', 'SS', 'card', 0, []],
  ['MT', 'KP', 'letter', 20, []],
  ['MT', 'KP', 'card', 0, []],
  ['MT', 'CN', 'letter', 580, [1563, 2311]],
  ['MT', 'CN', 'letter', 580.01, [1612, 2360]],
  ['MT', 'DE', 'letter', 1840, [2891]],
  ['MT', 'DE', 'letter', 1841, [2902]],
  ['MT', 'JP', 'letter', 1920, [6651]],
  ['MT', 'JP', 'letter', 1921, [6702]],
]
it('checks MaltaPost retail prices and references across all five named foreign zones', () => {
  for (const [from, to, kind, g, prices] of checks) {
    const rows = quote(from, to, kind, g, day).rows
    expect(
      rows.map((r) => r.price),
      [from, to, kind, g].join(' '),
    ).toEqual(prices)
    for (const [i, row] of rows.entries()) {
      expect(row.service).toBe(i === 0 ? 'plain' : 'registered')
      expect(row.extra).toBe(0)
      const file = kind === 'card' ? 73760 : to === 'MT' ? 74190 : i === 0 ? 73908 : 74147
      expect(row.source).toBe(base + file)
    }
  }
})
it('limits foreign registration to its own table, not the domestic or ordinary maximum', () => {
  for (const to of ['DE', 'KZ', 'US', 'CN', 'JP']) {
    expect(quote('MT', to, 'letter', 1000, day).rows.map((r) => r.service)).toEqual([
      'plain',
      'registered',
    ])
    expect(quote('MT', to, 'letter', 1000.01, day).rows.map((r) => r.service)).toEqual(['plain'])
    expect(quote('MT', to, 'letter', 2000.01, day).error).toBe('outside')
  }
  expect(quote('MT', 'MT', 'letter', 2000, day).rows.map((r) => r.service)).toEqual([
    'plain',
    'registered',
  ])
  expect(quote('MT', 'MT', 'card', 0, day).error).toBe('unpriced')
})
it('keeps the MaltaPost observation within its reviewed window', () => {
  for (const when of ['2026-12-11', '2027-01-01']) {
    expect(quote('MT', 'MT', 'letter', 20, when).rows).toEqual([])
    expect(quote('MT', 'CN', 'letter', 20, when).rows).toEqual([])
    expect(quote('MT', 'DE', 'card', 0, when).rows).toEqual([])
  }
})
