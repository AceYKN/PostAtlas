import { expect, it } from 'vitest'
import { quote } from '../packages/calculator'
const date = new Date('2026-12-13T16:00:00Z')
const calc = (to: string, g: number, card = false, day = '2026-12-13') =>
  quote('BB', to, card ? 'card' : 'letter', g, day, date)

it('BB inland published tenths, sub-tenth gaps, and first postcard bracket', () => {
  let previous = 0
  for (const [limit, cents] of [
    [20, 65],
    [100, 140],
    [250, 260],
    [500, 505],
    [1000, 855],
    [2000, 1350],
  ] as const) {
    for (const delta of [0.001, 0.01, 0.05, 0.099])
      expect(calc('BB', previous + delta)).toMatchObject({ rows: [], error: 'unpriced' })
    for (const g of [previous + 0.1, previous + 1, limit]) {
      const { rows } = calc('BB', g)
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({
        price: cents,
        limit,
        service: 'plain',
        extra: 0,
        proof: 'none',
        method: 'branch',
      })
    }
    previous = limit
  }
  expect(calc('BB', 2000.01).rows).toEqual([])
  for (const g of [0, 2001]) {
    expect(calc('BB', g, true).rows).toMatchObject([
      { price: 65, format: '≥ 0.1 g · ≤ 20 g', service: 'plain', extra: 0 },
    ])
  }
})

it('BB SI 48 p.4 priority per 10g started; BPS named air destinations only, 2 kg documents cap', () => {
  for (const [to, base, inc] of [
    ['TT', 150, 60],
    ['JM', 150, 60],
    ['CA', 180, 100],
    ['US', 180, 100],
    ['DE', 220, 120],
    ['GB', 220, 120],
    ['CN', 275, 150],
    ['JP', 275, 150],
    ['ZA', 275, 150],
  ] as const) {
    for (const g of [0.01, 1, 10, 10.01, 11, 20, 20.01, 21, 250, 500, 999.9, 1990, 1990.1, 2000]) {
      const result = calc(to, g)
      const units = Math.ceil(g / 10)
      expect(result.rows).toHaveLength(1)
      expect(result.rows[0]).toMatchObject({
        price: base + inc * (units - 1),
        extra: 0,
        service: 'air',
        proof: 'none',
        method: 'branch',
        limit: units * 10,
      })
      expect(result.rows[0]?.source).toContain('48.pdf#page=4')
      expect(result.rows[0]?.extraSource).toBe('https://bps.gov.bb/posting-internationally/')
    }
    expect(calc(to, 2000.001).rows).toEqual([])
    expect(calc(to, 10, true).rows).toEqual([])
  }
})

it('BB not a global fallback, no unconfirmed service or retroactivity', () => {
  for (const to of [
    'AS',
    'GU',
    'PR',
    'VI',
    'MP',
    'UM',
    'QA',
    'LY',
    'PS',
    'AR',
    'LV',
    'LT',
    'VE',
    'BO',
    'BA',
    'AX',
  ])
    expect(calc(to, 10)).toMatchObject({ rows: [], error: 'unpriced' })
  expect(calc('US', 10, false, '2026-12-11')).toMatchObject({ rows: [], error: 'unpriced' })
  expect(calc('US', 10, false, '2026-12-14')).toMatchObject({ rows: [], error: 'unpriced' })
})
