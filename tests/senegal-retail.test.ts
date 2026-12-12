import { expect, it } from 'vitest'
import { bands, units, quote as liveQuote } from '../packages/calculator'
import { majorAmount, tariffAmount } from '../packages/calculator/money'
import { exchange } from '../packages/calculator/fx'
import areas from '../packages/postal-data/areas.json'
import { fixtureQuote as quote } from './fixtureClock'

const day = '2026-12-13'
const page = 'https://www.laposte.sn/simulateur-prix-envoi-colis-lettres/'
const letter = (to: string, g: number) => quote('SN', to, 'letter', g, day)
const prices = (to: string, g: number) => letter(to, g).rows.map((row) => row.price / 100)
const edges = [10, 20, 40, 60, 80, 100, 250, 500]
const zones = [
  ['SN', [200, 200, 425, 425, 425, 425, 725, 1105]],
  ['ML', [300, 400, 700, 800, 850, 950, 1650, 2200]],
  ['FR', [450, 525, 1000, 1150, 1300, 1450, 3100, 4000]],
  ['DE', [500, 550, 1100, 1200, 1350, 1500, 3250, 4550]],
  ['CA', [550, 650, 1200, 1450, 1650, 1850, 4150, 4950]],
  ['CN', [650, 900, 1650, 2100, 2500, 2950, 6850, 7550]],
] as const

it('SN reproduces ordinary and registered mail at all verified whole-gram steps in all six zones', () => {
  for (const [to, base] of zones) {
    expect(bands('SN', to)).toEqual(edges)
    let low = 0
    edges.forEach((edge, i) => {
      const price = base[i]
      for (const g of [low + 1, edge]) {
        expect(letter(to, g).rows).toMatchObject([
          { service: 'plain', limit: edge, price: price * 100, extra: 0, source: page },
          {
            service: 'registered',
            limit: edge,
            price: (price + 1500) * 100,
            extra: 150000,
            source: page,
            extraSource: page,
          },
        ])
        expect(prices(to, (g / 1000) * units.kg)).toEqual([price, price + 1500])
      }
      low = edge
    })
    for (const g of [0.1, 1.5, 10.1, 20.1, 0.0201 * units.kg, 499.9, 500.1, 501, 1000, 2000, 3000]) {
      expect(letter(to, g)).toMatchObject({ error: 'unpriced', rows: [] })
    }
  }
  expect(letter('SN', 0).error).toBe('invalid')
})

it('SN matches live calculator results and separates the basic fee from AR and Express', () => {
  expect(prices('SN', 20)).toEqual([200, 1700])
  expect(prices('SN', 21)[0]).toBe(425)
  expect(prices('ML', 10)[0]).toBe(300)
  expect(prices('FR', 11)[0]).toBe(525)
  expect(prices('DE', 40)[0]).toBe(1100)
  expect(prices('CA', 250)[0]).toBe(4150)
  expect(prices('CN', 20)).toEqual([900, 2400])
  expect(prices('CN', 21)[0]).toBe(1650)
  expect(prices('CN', 500)[0]).toBe(7550)
})

it('SN has 186 explicitly mapped foreign destinations, withholding unresolved country labels and cards', () => {
  const mapped = Object.keys(areas).filter((to) => to !== 'SN' && letter(to, 20).rows.length)
  expect(mapped).toHaveLength(186)
  const profile = zones
    .slice(1)
    .map(([rep]) => mapped.filter((to) => prices(to, 20)[0] === prices(rep, 20)[0]).length)
  expect(profile).toEqual([14, 13, 73, 39, 47])
  for (const to of [
    'CG',
    'CD',
    'ST',
    'GB',
    'MK',
    'SZ',
    'AG',
    'KN',
    'MF',
    'SX',
    'VC',
    'TT',
    'KR',
    'KP',
    'KH',
    'FM',
    'NP',
    'PG',
    'ZZ',
  ]) {
    expect(bands('SN', to)).toEqual([])
    expect(letter(to, 10).error).toBe('unpriced')
  }
  for (const to of Object.keys(areas))
    expect(quote('SN', to, 'card', 0, day)).toMatchObject({ rows: [], error: 'unpriced' })
  expect(prices('CI', 20)).toEqual([400, 1900])
  expect(prices('TG', 20)).toEqual([400, 1900])
  expect(prices('CN', 0.02 * units.kg)).toEqual([900, 2400])
  expect(prices('TW', 0.021 * units.kg)).toEqual([1650, 3150])
})

it('SN keeps XOF as whole West African CFA francs in the default hundredth-scale store', () => {
  const price = letter('CN', 20).rows[1].price
  expect(price).toBe(240000)
  expect(majorAmount(price, 'XOF')).toBe(2400)
  expect(tariffAmount(price, 'XOF', 'en-US')).toMatch(/2,400$/)
  expect(
    exchange('XOF', 'EUR', price, 'en-US', {
      XOF: { rate: 600, date: day },
      EUR: { rate: 1, date: day },
    })?.display,
  ).toMatch(/4\.00$/)
})

it('SN uses a Dakar-local snapshot and does not imply an official start or end', () => {
  const now = (s: string) => liveQuote('SN', 'CN', 'letter', 20, undefined, new Date(s))
  expect(now('2026-12-12T21:29:30Z').rows).toEqual([])
  expect(now('2026-12-12T21:30:00Z').timing).toMatchObject({
    basis: 'observed',
    kind: 'current',
    postingDay: '2026-12-12',
  })
  expect(quote('SN', 'CN', 'letter', 20, '2026-12-11').rows).toEqual([])
  expect(quote('SN', 'CN', 'letter', 20, '2026-12-12').timing).toMatchObject({
    basis: 'observed',
    kind: 'historical',
  })
  expect(quote('SN', 'CN', 'letter', 20, '2026-12-14').rows).toEqual([])
  expect(now('2026-12-31T23:59:59Z').rows).toHaveLength(2)
  expect(now('2027-01-01T00:00:00Z').rows).toEqual([])
})
