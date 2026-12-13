import { expect, it } from 'vitest'
import { quote as liveQuote } from '../packages/calculator'
import { fixtureQuote as quote } from './fixtureClock'

const day = '2026-12-13'
const checks: [string, string, 'letter' | 'card', number, number[]][] = [
  ['AZ', 'AZ', 'card', 0, [30, 90]],
  ['AZ', 'EE', 'card', 0, [90, 510]],
  ['AZ', 'CN', 'card', 0, [100, 520]],
  ['AZ', 'AZ', 'letter', 20.1, [40, 100]],
  ['AZ', 'TR', 'letter', 50, [140, 560]],
  ['AZ', 'KZ', 'letter', 100, [210, 630]],
  ['AZ', 'FR', 'letter', 50.1, [250, 670]],
  ['AZ', 'CN', 'letter', 101, []],
  ['AZ', 'AM', 'card', 0, []],
  ['MK', 'MK', 'card', 0, [1900, 8400]],
  ['MK', 'RS', 'card', 0, [8800, 26500]],
  ['MK', 'MK', 'letter', 50.1, [5800, 12300]],
  ['MK', 'MK', 'letter', 2000, [17600, 24100]],
  ['MK', 'AL', 'letter', 50, [8800, 26500]],
  ['MK', 'BG', 'letter', 100, [12600, 30300]],
  ['MK', 'GR', 'letter', 1001, [133800, 151500]],
  ['MK', 'DE', 'letter', 20, []],
  ['KZ', 'KZ', 'card', 0, [35000, 55000]],
  ['KZ', 'CN', 'card', 0, [40000, 130000]],
  ['KZ', 'KZ', 'letter', 100, [42000, 68000]],
  ['KZ', 'KZ', 'letter', 251, []],
  ['KZ', 'JP', 'letter', 50, [130000, 150000, 280000]],
  ['KZ', 'CN', 'letter', 100, [180000, 220000, 320000]],
  ['KZ', 'FR', 'letter', 250, [330000, 420000, 500000]],
  ['KZ', 'AZ', 'letter', 500, [640000, 680000, 750000]],
  ['KZ', 'US', 'letter', 501, []],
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
    ['AZ', 'CN', '2026-12-11'],
    ['MK', 'AL', '2026-04-30'],
    ['KZ', 'CN', '2026-12-11'],
  ]) {
    expect(quote(from, to, 'letter', 20, before).rows).toEqual([])
    expect(quote(from, to, 'letter', 20, '2027-01-01').rows).toEqual([])
  }
})

it('discloses the actual postcard constraint, independently of the previous letter weight', () => {
  for (const to of ['KZ', 'JP']) {
    const card = quote('KZ', to, 'card', 200, day).rows
    expect(card.map(({ service, format }) => [service, format])).toEqual([
      ['plain', '≤ 10 g'],
      ['registered', '≤ 10 g'],
    ])
  }
  for (const to of ['AZ', 'EE', 'FR']) {
    const formats = quote('AZ', to, 'card', 100, day).rows.map((row) => row.format)
    expect(formats).toEqual(['140 × 90 – 235 × 120 mm', '140 × 90 – 235 × 120 mm'])
    expect(quote('AZ', to, 'letter', 100, day).rows[0].format).toContain('245 × 165 × 5 mm')
  }
})

// Separate lookup of the printed ordinary / air (KZ international only) / registered totals.
// The middle sample of each triplet still belongs to its original band.
it('checks each inclusive printed cutoff immediately below, at and above it', () => {
  const routes: [string, string, number[], number[][]][] = [
    [
      'AZ',
      'AZ',
      [20, 50, 100],
      [
        [30, 90],
        [40, 100],
        [50, 110],
      ],
    ],
    [
      'AZ',
      'EE',
      [20, 50, 100],
      [
        [90, 510],
        [140, 560],
        [210, 630],
      ],
    ],
    [
      'AZ',
      'CN',
      [20, 50, 100],
      [
        [100, 520],
        [160, 580],
        [250, 670],
      ],
    ],
    [
      'MK',
      'MK',
      [50, 100, 250, 500, 1000, 2000],
      [
        [4300, 10800],
        [5800, 12300],
        [7200, 13700],
        [9600, 16100],
        [12800, 19300],
        [17600, 24100],
      ],
    ],
    [
      'MK',
      'RS',
      [50, 100, 250, 500, 1000, 2000],
      [
        [8800, 26500],
        [12600, 30300],
        [25200, 42900],
        [36000, 53700],
        [69000, 86700],
        [133800, 151500],
      ],
    ],
    [
      'KZ',
      'KZ',
      [50, 100, 250],
      [
        [40000, 62000],
        [42000, 68000],
        [44000, 85000],
      ],
    ],
    [
      'KZ',
      'JP',
      [50, 100, 250, 500],
      [
        [130000, 150000, 280000],
        [180000, 220000, 320000],
        [330000, 420000, 500000],
        [640000, 680000, 750000],
      ],
    ],
  ]
  for (const [from, to, limits, prices] of routes) {
    for (const [i, limit] of limits.entries()) {
      for (const delta of [-0.001, 0, 0.001]) {
        const g = limit + delta
        const expected = (delta > 0 ? prices[i + 1] : prices[i]) ?? []
        const result = quote(from, to, 'letter', g, day)
        expect(
          result.rows.map((r) => r.price),
          from + '→' + to + ' ' + g + ' g',
        ).toEqual(expected)
        if (expected.length === 0) expect(result.error).toBe('outside')
      }
    }
  }
})

it('KZ distinguishes the Qazpost year end from its narrower coverage and review dates', () => {
  const at = (iso: string) => liveQuote('KZ', 'CN', 'letter', 100, undefined, new Date(iso))
  expect(quote('KZ', 'CN', 'letter', 100, '2026-12-11').timing).toMatchObject({
    reason: 'before-supported-range',
  })
  expect(quote('KZ', 'CN', 'letter', 100, '2026-12-31').timing).toMatchObject({
    kind: 'scheduled',
    basis: 'published',
    effectiveFrom: '2026-01-01',
    effectiveThrough: '2026-12-31',
  })
  expect(at('2026-12-31T18:59:59.999Z').rows.map((r) => r.price)).toEqual([180000, 220000, 320000])
  expect(at('2026-12-31T19:00:00Z')).toMatchObject({
    rows: [],
    timing: { kind: 'unavailable', reason: 'official-end' },
  })
})
