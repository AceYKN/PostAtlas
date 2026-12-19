import { expect, it } from 'vitest'
import { quote } from '../packages/calculator'
import { majorAmount } from '../packages/calculator/money'
import evidence from '../docs/tariff-evidence/comoros-2026-12-19.json'

const clock = new Date('2026-12-20T00:00:00Z')
it('uses the published inclusive ordinary-letter bands and undiscounted whole KMF', () => {
  const limits = [20, 50, 100, 250, 500, 1000, 2000]
  for (const [routes, prices] of [
    [['KM'], [250, 350, 650, 1400, 2800, 5600, 8400]],
    [['FR'], [500, 950, 1600, 2900, 6500, 12700, 21150]],
    [['RE', 'MG', 'SC', 'MU'], [450, 800, 1200, 2550, 4900, 9800, 15400]],
  ] as const) {
    for (const to of routes) {
      for (const [i, limit] of limits.entries()) {
        for (const grams of [(limits[i - 1] ?? 0) + 0.01, limit]) {
          const { rows } = quote('KM', to, 'letter', grams, undefined, clock)
          expect(rows).toMatchObject([
            { service: 'plain', method: 'branch', price: prices[i], limit, source: evidence.sources.tariff },
          ])
          expect(majorAmount(rows[0].price, 'KMF')).toBe(prices[i])
        }
      }
      expect(quote('KM', to, 'letter', 2000.01, undefined, clock).rows).toEqual([])
      expect(quote('KM', to, 'card', 20, undefined, clock).rows).toEqual([])
    }
  }
})
it('does not extend official named zones or go back before the effective date', () => {
  for (const to of ['DE', 'US', 'YT', 'EG', 'GB'])
    expect(quote('KM', to, 'letter', 20, undefined, clock).rows).toEqual([])
  const asOf = (date: string) => quote('KM', 'FR', 'letter', 20, date, clock)
  expect(asOf('2026-06-18').rows).toEqual([])
  expect(asOf('2026-06-19').rows[0].price).toBe(500)
})
