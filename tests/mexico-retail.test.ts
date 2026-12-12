import { expect, it } from 'vitest'
import { quote, priceLabel } from '../packages/calculator'
import audit from '../packages/postal-data/audit.json'

const now = new Date('2026-12-13T15:00:00Z')
const calc = (to: string, grams: number, card = false, date = '2026-12-13') =>
  quote('MX', to, card ? 'card' : 'letter', grams, date, now)

it('MX national individual letter TOTAL and Registrado, never add the inclusive receipt', () => {
  let previous = 0
  for (const [limit, amount] of [
    [20, 700],
    [40, 750],
    [60, 900],
    [80, 1000],
    [100, 1250],
    [200, 1400],
    [300, 1550],
    [400, 1850],
    [500, 2100],
    [1000, 2800],
  ] as const) {
    for (const g of [previous + 0.001, limit]) {
      const { rows } = calc('MX', g)
      expect(rows).toHaveLength(2)
      expect(rows[0]).toMatchObject({
        service: 'plain',
        method: 'branch',
        proof: 'none',
        price: amount,
        extra: 0,
        limit,
      })
      expect(rows[1]).toMatchObject({
        service: 'registered',
        method: 'branch',
        proof: 'depends',
        price: amount + 900,
        extra: 900,
        limit,
      })
      expect(rows[0]?.source).toContain('/975621/1_Cartas_y_Tarjetas_Postales_2026.pdf#page=1')
      expect(rows[1]?.source).toBe(rows[0]?.source)
      expect(rows[1]?.extraSource).toContain(
        '/975630/4_Servicios_Adicionales_Individuales__Nal__2026.pdf#page=1',
      )
    }
    previous = limit
  }
  for (const g of [1000.001, 1001, 2000])
    expect(calc('MX', g)).toMatchObject({ rows: [], error: 'outside' })
  expect(calc('MX', 0, true).rows).toMatchObject([
    { service: 'plain', price: 700, format: '≤ 20 g', extra: 0 },
  ])
})

it('MX non-commercial US air documents: printed zone A TOTAL, not a rounded recomputation or a parcel rate', () => {
  let previous = 0
  for (const [limit, amount] of [
    [20, 1150],
    [50, 1800],
    [100, 2850],
    [250, 6000],
    [500, 11950],
    [1000, 23899],
  ] as const) {
    for (const g of [previous + 0.001, limit]) {
      const { rows } = calc('US', g)
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({
        service: 'air',
        proof: 'none',
        method: 'branch',
        price: amount,
        extra: 0,
        limit,
        format: 'Sin valor comercial',
      })
      expect(rows[0]?.source).toContain(
        '/975624/8_INTERNACIONAL_Cartas__Impresos_y_Pequenos_Paquetes_2026.pdf#page=1',
      )
    }
    previous = limit
  }
  expect(priceLabel(calc('US', 1000).rows[0]!.price, 'MX', 'en')).toContain('238.99')
  for (const g of [1000.001, 1001, 2000])
    expect(calc('US', g)).toMatchObject({ rows: [], error: 'unpriced' })
  expect(calc('US', 0, true).rows).toMatchObject([
    { service: 'air', price: 1150, format: 'Sin valor comercial · ≤ 20 g', extra: 0 },
  ])
})

it('MX no unconfirmed destination, parcel, history or forecast; recheck bound uses local time', () => {
  for (const d of ['CA', 'PR', 'GU', 'VI', 'GT', 'BR', 'CN', 'ES', 'FR', 'JP', 'AU', 'EG'])
    for (const card of [true, false])
      expect(calc(d, 20, card)).toMatchObject({ rows: [], error: 'unpriced' })
  for (const day of ['2026-12-11', '2026-12-14']) expect(calc('US', 20, false, day).rows).toEqual([])
  const observed = new Date(audit.origins.MX.period.observedAt)
  const asOf = (at: Date) => quote('MX', 'US', 'letter', 20, undefined, at)
  expect(asOf(new Date(observed.getTime() - 1)).rows).toEqual([])
  expect(asOf(observed).rows).toHaveLength(1)
  expect(asOf(new Date('2027-01-01T05:59:59.999Z')).rows).toHaveLength(1)
  expect(asOf(new Date('2027-01-01T06:00:00Z')).rows).toEqual([])
})
