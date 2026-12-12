import { expect, it } from 'vitest'
import { quote, priceLabel } from '../packages/calculator'
import audit from '../packages/postal-data/audit.json'

const now = new Date('2026-12-13T15:00:00Z')
const calc = (to: string, grams: number, card = false, date = '2026-12-13') =>
  quote('PY', to, card ? 'card' : 'letter', grams, date, now)

it('PY domestic conventional letter and domestic first postcard bracket only', () => {
  let previous = 0
  for (const [limit, guaranies] of [
    [20, 2200],
    [50, 2400],
    [100, 2500],
    [250, 4000],
    [500, 5500],
  ] as const) {
    for (const g of [previous + 0.001, limit]) {
      const { rows } = calc('PY', g)
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({
        service: 'plain',
        method: 'branch',
        proof: 'none',
        price: guaranies * 100,
        limit,
        extra: 0,
      })
      expect(rows[0]?.source).toContain(
        'correoparaguayo.gov.py/sitio/por-solo-g-2200-el-correo-paraguayo-lleva-tu-correspondencia-19/',
      )
      expect(priceLabel(rows[0]!.price, 'PY', 'en').replace(/\D/g, '')).toEqual(String(guaranies))
    }
    previous = limit
  }
  expect(calc('PY', 500.001)).toMatchObject({ rows: [], error: 'unpriced' })
  const card = calc('PY', 0, true)
  expect(card.rows).toMatchObject([{ service: 'plain', price: 220000, format: '≤ 20 g', extra: 0 }])
  expect(card.rows[0]?.source).toContain('Tarfifas-convencional-nacional_11zon.pdf#page=3')
})

it('PY 6 official LC document zones, named destinations only; 21 g changes fare, it is not a service ban', () => {
  for (const [countries, zone, price] of [
    ['AR BO BR CL UY', 1, 12000],
    ['CO EC PE', 2, 13000],
    ['US', 3, 15000],
    ['CA', 4, 16000],
    ['ES', 6, 17000],
    ['DE', 7, 18000],
  ] as const) {
    for (const to of countries.split(' ')) {
      for (const g of [1, 10, 20]) {
        const { rows } = calc(to, g)
        expect(rows).toHaveLength(1)
        expect(rows[0]).toMatchObject({
          service: 'plain',
          proof: 'none',
          method: 'branch',
          price: price * 100,
          extra: 0,
          limit: 20,
        })
        expect(rows[0]?.source).toBe(
          'https://apps.correoparaguayo.gov.py:444/tarifario/tarifas.php?tipo=1&peso=20&pais=' +
            zone +
            '&tarifar=TARIFAR',
        )
      }
      for (const g of [20.001, 21, 100])
        expect(calc(to, g)).toMatchObject({ rows: [], error: 'unpriced' })
      expect(calc(to, 0, true)).toMatchObject({ rows: [], error: 'unpriced' })
    }
  }
})

it('PY no macroregional fallback, no delivery inference, no backdating and local midnight cutoff', () => {
  for (const destination of ['FR', 'VE', 'AU', 'CN', 'MX', 'ZA', 'NZ', 'JP', 'PR'])
    expect(calc(destination, 20)).toMatchObject({ rows: [], error: 'unpriced' })
  for (const day of ['2026-12-11', '2026-12-14']) expect(calc('AR', 20, false, day).rows).toEqual([])
  const observed = new Date(audit.origins.PY.period.observedAt)
  const asOf = (at: Date) => quote('PY', 'AR', 'letter', 20, undefined, at)
  expect(asOf(new Date(observed.getTime() - 1)).rows).toEqual([])
  expect(asOf(observed).rows).toHaveLength(1)
  expect(asOf(new Date('2027-01-01T02:59:59.999Z')).rows).toHaveLength(1)
  expect(asOf(new Date('2027-01-01T03:00:00Z')).rows).toEqual([])
})
