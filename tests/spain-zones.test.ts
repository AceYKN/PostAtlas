import { expect, it } from 'vitest'
import { fixtureQuote as quote } from './fixtureClock'
const day = '2026-12-13'
const ordinary = (to: string, grams: number) => quote('ES', to, 'letter', grams, day)
const card = (to: string) => quote('ES', to, 'card', 0, day)
it('uses Correos Zone 2, not geography, for five normalised letters and postcards', () => {
  for (const to of ['AL', 'BA', 'CY', 'MD', 'MT']) {
    for (const grams of [0.001, 19.999, 20]) {
      const rows = ordinary(to, grams).rows
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({
        service: 'plain',
        price: 210,
        extra: 0,
        limit: 20,
        source:
          'https://www.correos.es/content/dam/correos/documentos/atc/tarifas/2026/Tarifas_Correos_2026_Peninsula_y_Baleares.pdf#page=6',
      })
    }
    expect(ordinary(to, 0).error).toBe('invalid')
    expect(ordinary(to, 20.001).rows).toEqual([])
    expect(card(to).rows).toHaveLength(1)
    expect(card(to).rows[0]).toMatchObject({
      service: 'plain',
      price: 210,
      extra: 0,
      limit: null,
      source:
        'https://www.correos.es/content/dam/correos/documentos/atc/tarifas/2026/Tarifas_Correos_2026_Peninsula_y_Baleares.pdf#page=6',
    })
    expect(card(to).rows[0].format).toContain('≤ 20 g')
    expect(quote('ES', to, 'card', 0, '2027-01-01').rows).toEqual([])
  }
})
it('leaves other Correos areas, domestic steps and quarantined destinations alone', () => {
  for (const [to, cents] of [
    ['ES', 96],
    ['DE', 200],
    ['CH', 200],
    ['FR', 200],
    ['CN', 210],
    ['US', 265],
    ['JP', 265],
  ] as const) {
    expect(ordinary(to, 20).rows.map((r) => r.price)).toEqual([cents])
    expect(card(to).rows.map((r) => r.price)).toEqual([cents])
  }
  expect(ordinary('ES', 20.001).rows.map((r) => r.price)).toEqual([115])
  expect(ordinary('ES', 50.001).rows).toEqual([])
  for (const to of ['AD', 'GE', 'AM', 'RU', 'IO', 'GS']) {
    expect(ordinary(to, 20).rows).toEqual([])
    expect(card(to).rows).toEqual([])
  }
})
