import { expect, it } from 'vitest'
import { bands, quote as liveQuote } from '../packages/calculator'
import { fixtureQuote as quote } from './fixtureClock'

const day = '2026-12-13'
const page = (n: number) =>
  'https://posta.co.ke/wp-content/uploads/2026/08/CIRCULAR-ON-REVIEW-OF-POSTAGE-AND-BOX-AND-BAG-RENTAL-RATES-2.pdf#page=' +
  n
const letters = (to: string, g: number) => quote('KE', to, 'letter', g, day)
const prices = (to: string, g: number) => letters(to, g).rows.map((r) => r.price / 100)
const cards = (to: string) => quote('KE', to, 'card', 0, day).rows
const tiers = [
  [20, 40, 680, 375],
  [50, 65, 930, 590],
  [100, 75, 1265, 920],
  [250, 85, 2220, 1730],
  [350, 150, 2920, 2330],
  [500, 250, 3610, 2990],
  [1000, 335, 5150, 4395],
  [2000, 435, 6675, 5760],
] as const

it('KE samples both sides of every inclusive band and distinguishes published limits from missing weights', () => {
  for (const to of ['KE', 'AU']) expect(bands('KE', to)).toEqual(tiers.map(([g]) => g))
  let low = 0
  for (const [limit, local, air, surface] of tiers) {
    for (const g of [low + 0.001, low + 1, limit]) {
      expect(prices('KE', g)).toEqual([local, local + 200])
      expect(prices('AU', g)).toEqual([surface, air, air + 200])
      expect(letters('AU', g).rows.every((r) => r.limit === limit)).toBe(true)
    }
    low = limit
  }
  for (const g of [2000.001, 2001]) {
    expect(letters('KE', g)).toMatchObject({ rows: [], error: 'outside' })
    expect(letters('AU', g)).toMatchObject({ rows: [], error: 'unpriced' })
  }
  expect(letters('KE', 0).error).toBe('invalid')
})

it('KE registration uses the inland or air continuation fee, never the separate surface amount', () => {
  expect(letters('KE', 20).rows).toMatchObject([
    { service: 'plain', price: 4000, extra: 0, source: page(1) },
    { service: 'registered', price: 24000, extra: 20000, extraSource: page(1) },
  ])
  expect(letters('AU', 21).rows).toMatchObject([
    { service: 'sea', price: 59000, extra: 0, source: page(5) },
    { service: 'air', price: 93000, extra: 0, source: page(2) },
    {
      service: 'registered',
      original: 'Air Mail · Letters · Registered',
      price: 113000,
      extra: 20000,
      source: page(2),
      extraSource: page(3),
    },
  ])
})

it('KE bills cards separately and maps only the named Australia direction', () => {
  expect(cards('KE')).toMatchObject([
    { service: 'plain', price: 14000, extra: 0, limit: null, source: page(1) },
  ])
  expect(cards('AU')).toMatchObject([
    {
      service: 'sea',
      price: 12500,
      extra: 0,
      format: 'Standard · ≤ 150 × 107 mm',
      limit: null,
      source: page(5),
    },
    {
      service: 'air',
      price: 21000,
      extra: 0,
      format: 'Standard · ≤ 150 × 107 mm',
      limit: null,
      source: page(2),
    },
  ])
  for (const to of ['NZ', 'UG', 'TZ', 'ZA', 'US', 'GB', 'CN', 'JP', 'ZZ']) {
    expect(letters(to, 20).error).toBe('unpriced')
    expect(cards(to)).toEqual([])
  }
})

it('KE observes the linked circular without inventing an effective date', () => {
  const at = (s: string) => liveQuote('KE', 'AU', 'letter', 20, undefined, new Date(s))
  expect(quote('KE', 'AU', 'letter', 20, '2026-12-12').rows).toEqual([])
  expect(at('2026-12-12T21:14:00Z').rows).toEqual([])
  expect(at('2026-12-12T21:15:00Z').timing).toMatchObject({ basis: 'observed', kind: 'current' })
  expect(at('2026-12-31T20:59:59Z').rows).toHaveLength(3)
  expect(at('2026-12-31T21:00:00Z').rows).toEqual([])
})
