import { expect, it } from 'vitest'
import { bands, quote as liveQuote } from '../packages/calculator'
import { fixtureQuote as quote } from './fixtureClock'

const day = '2026-12-13'
const pdf = 'https://www.mauritiuspost.mu/app/uploads/2026/11/Tariff_2026_Nov.pdf'
const letters = (to: string, g: number) => quote('MU', to, 'letter', g, day)
const prices = (to: string, g: number) => letters(to, g).rows.map((r) => r.price / 100)
const cards = (to: string) => quote('MU', to, 'card', 0, day).rows

it('MU inland letters, started increments and registration without optional AR or express', () => {
  for (const [g, base] of [
    [0.001, 20],
    [20, 20],
    [20.001, 22],
    [21, 22],
    [30, 22],
    [30.001, 24],
    [31, 24],
    [1995, 416],
    [1996, 416],
    [2000, 416],
  ] as const)
    expect(prices('MU', g)).toEqual([base, base + 35])
  expect(letters('MU', 20).rows).toMatchObject([
    { service: 'plain', price: 2000, limit: 20, extra: 0, source: pdf },
    { service: 'registered', price: 5500, limit: 20, extra: 3500, extraSource: pdf },
  ])
  expect(cards('MU')).toMatchObject([
    { service: 'plain', price: 1000, extra: 0, source: pdf, limit: null },
  ])
})

it('MU named airmail zones: letter and postcard columns differ; final partial unit ends at 2000 g', () => {
  const zones = [
    ['KM MG RE SC', 27, 20],
    ['BD IN LK PK', 28, 21],
    ['AU CA NZ', 32, 22],
  ] as const
  const seen = new Set<string>()
  for (const [codes, first, step] of zones)
    for (const to of codes.split(' ')) {
      seen.add(to)
      const limits = bands('MU', to)
      expect(limits).toHaveLength(201)
      expect(limits.slice(-3)).toEqual([1985, 1995, 2000])
      for (const [g, count, limit] of [
        [0.001, 0, 5],
        [5, 0, 5],
        [5.001, 1, 15],
        [6, 1, 15],
        [15, 1, 15],
        [15.001, 2, 25],
        [16, 2, 25],
        [20, 2, 25],
        [1995, 199, 1995],
        [1995.001, 200, 2000],
        [1996, 200, 2000],
        [2000, 200, 2000],
      ] as const) {
        const base = first + count * step
        expect(letters(to, g).rows).toMatchObject([
          { service: 'air', limit, price: 100 * base, extra: 0, source: pdf },
          { service: 'registered', limit, price: 100 * (base + 100), extra: 10000, extraSource: pdf },
        ])
      }
      expect(cards(to)).toMatchObject([
        { service: 'air', price: 3200, extra: 0, limit: null, format: '≤ 105 × 148 mm', source: pdf },
      ])
    }
  expect(seen.size).toBe(11)
})

it('MU matches the registered-air calculator for each sampled zone and does not infer other products or corridors', () => {
  expect(prices('MG', 20)).toEqual([67, 167])
  expect(prices('IN', 6)).toEqual([49, 149])
  expect(prices('CA', 5)).toEqual([32, 132])
  expect(prices('MG', 2000)).toEqual([4027, 4127])
  for (const to of ['MU', 'MG', 'IN', 'CA']) {
    for (const g of [2000.001, 2001])
      expect(letters(to, g)).toMatchObject({ error: 'unpriced', rows: [] })
    expect(letters(to, 0).error).toBe('invalid')
  }
  for (const to of ['CN', 'US', 'DE', 'JP', 'FR', 'ZA', 'ZZ']) {
    expect(letters(to, 20).error).toBe('unpriced')
    expect(cards(to)).toEqual([])
  }
})

it('MU uses the announced local effective day and a separate review cutoff', () => {
  const at = (s: string) => liveQuote('MU', 'MG', 'letter', 20, undefined, new Date(s))
  expect(quote('MU', 'MG', 'letter', 20, '2026-11-09').rows).toEqual([])
  expect(quote('MU', 'MG', 'letter', 20, '2026-11-10').timing).toMatchObject({
    basis: 'published',
    kind: 'historical',
  })
  expect(at('2026-12-31T19:59:59Z').rows).toHaveLength(2)
  expect(at('2026-12-31T20:00:00Z').rows).toEqual([])
})
