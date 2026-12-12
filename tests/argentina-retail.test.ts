import { expect, it } from 'vitest'
import { quote } from '../packages/calculator'
const now = new Date('2026-12-13T15:00:00Z')
const route = (to: string, g: number, card = false, day = '2026-12-13') =>
  quote('AR', to, card ? 'card' : 'letter', g, day, now).rows

it('AR Persona domestic basic and Certificada Plus use different boundaries', () => {
  for (const [g, a, b] of [
    [0.1, 4500, 22400],
    [20, 4500, 22400],
    [100, 4500, 22400],
    [100.01, 6800, 22400],
    [150, 6800, 22400],
    [150.01, 6800, 29600],
    [500, 6800, 29600],
  ] as const) {
    const rows = route('AR', g)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({
      price: a * 100,
      service: 'plain',
      extra: 0,
      limit: g <= 100 ? 100 : 500,
      method: 'branch',
      proof: 'none',
    })
    expect(rows[1]).toMatchObject({
      price: b * 100,
      service: 'registered',
      extra: 0,
      limit: g <= 150 ? 150 : 500,
      method: 'branch',
      proof: 'depends',
    })
    expect(rows[0]?.source.endsWith('/carta-simple-0')).toBe(true)
    expect(rows[1]?.source.endsWith('/carta-certificada-plus')).toBe(true)
  }
  expect(route('AR', 500.01)).toEqual([])
  expect(route('AR', 0, true)).toEqual([])
})

it('AR Limítrofes first column, full prices not add-ons, no receipt', () => {
  for (const to of ['BO', 'BR', 'CL', 'PY', 'UY']) {
    let previous = 0
    for (const [limit, a, b] of [
      [20, 9100, 24000],
      [150, 18600, 32400],
      [250, 26400, 37700],
      [500, 35200, 50200],
      [1000, 61500, 76400],
      [1500, 84300, 101100],
      [2000, 108900, 123900],
    ] as const) {
      for (const weight of [previous + 0.01, limit]) {
        const rows = route(to, weight)
        expect(rows).toHaveLength(2)
        expect(rows[0]).toMatchObject({
          price: a * 100,
          service: 'plain',
          extra: 0,
          limit,
          method: 'branch',
          proof: 'none',
        })
        expect(rows[1]).toMatchObject({
          price: b * 100,
          service: 'registered',
          extra: 0,
          limit,
          method: 'branch',
          proof: 'depends',
        })
        expect(rows[0]?.source.endsWith('/carta-simple-2')).toBe(true)
        expect(rows[1]?.source.endsWith('/carta-certificada-0')).toBe(true)
      }
      previous = limit
    }
    expect(route(to, 2000.01)).toEqual([])
    expect(route(to, 0, true)).toEqual([])
  }
})

it('AR does not infer non-neighbours, territorial exceptions or retroactive fares', () => {
  for (const to of ['PE', 'GB', 'FK', 'VE', 'AU', 'US', 'CN', 'ZA', 'UY']) {
    if (to !== 'UY') expect(route(to, 20)).toEqual([])
    expect(route(to, 20, false, '2026-12-11')).toEqual([])
    expect(route(to, 20, false, '2026-12-14')).toEqual([])
  }
})
