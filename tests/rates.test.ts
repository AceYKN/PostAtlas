import { it, expect, describe } from 'vitest'
import { quote, operators, serviceInterruption } from '../packages/calculator'
const prices = (a: string, b: string, g: number) =>
  quote(a, b, 'letter', g, '2026-12-13').rows.map((row) => row.price)
describe('operator tariff examples in minor units', () => {
  it('respects the inclusive airmail boundary and add-on', () => {
    expect(prices('JP', 'DE', 25)).toEqual([120, 140, 600])
    expect(prices('JP', 'DE', 25.01)).toEqual([190, 220, 680])
    expect(prices('JP', 'DE', 50.01)).toEqual([320, 420, 880])
    expect(prices('JP', 'JP', 50)).toEqual([110, 320, 460, 590])
  })
  it('does not infer surface availability from a published price', () => {
    expect(prices('JP', 'BR', 20)).toEqual([160, 620])
    expect(prices('JP', 'CN', 20)).toEqual([120, 120, 580])
    expect(prices('JP', 'US', 1000)).toEqual([1850, 2860, 3320])
  })
  it('uses a flat postcard rate', () =>
    expect(quote('JP', 'DE', 'card', 0).rows.map((r) => r.price)).toEqual([90, 100]))
  it('keeps German products distinct', () => {
    expect(prices('DE', 'JP', 20)).toEqual([125, 495])
    expect(prices('DE', 'JP', 20.1)).toEqual([180, 550])
    expect(prices('DE', 'DE', 50)).toEqual([110, 345, 375])
    expect(quote('DE', 'JP', 'letter', 20, '2027-01-01').rows).toHaveLength(0)
  })
  it('only quotes tracked products on mapped routes', () => {
    expect(prices('GB', 'DE', 100)).toEqual([360, 860])
    expect(prices('GB', 'GB', 20)).toEqual([91, 180, 291, 380])
    expect(prices('GB', 'BR', 100)).toEqual([360])
  })
  it('blocks bad weights, unknown origins and oversize items', () => {
    for (const g of [NaN, Infinity, -1, 0, 2000.1]) expect(prices('JP', 'DE', g)).toEqual([])
    expect(prices('ZZ', 'DE', 10)).toEqual([])
    expect(prices('JP', 'ZZ', 10)).toEqual([])
  })
  it('validates all Japanese zone mappings', () => {
    for (const k of [...operators.JP.air, ...operators.JP.surface])
      expect(operators.JP.zones[k]).toBeDefined()
  })
})

describe('Royal Mail incident bulletin', () => {
  it('blocks nationwide suspensions before adding letters or cards', () => {
    for (const to of ['AF', 'HT', 'IR', 'SD', 'SO', 'SY', 'YE'])
      for (const kind of ['letter', 'card'] as const)
        expect(quote('GB', to, kind, 20, '2026-12-13')).toEqual({ rows: [], error: 'suspended' })
    expect(prices('GB', 'FR', 20)).toEqual([360, 860])
    expect(prices('GB', 'SE', 20)).toEqual([360, 860])
  })
  it('uses inclusive suspension and exclusive reopening dates', () => {
    expect(quote('GB', 'SO', 'card', 0, '1991-10-12').error).toBe('unpriced')
    expect(quote('GB', 'SO', 'card', 0, '1991-11-01').error).toBe('suspended')
    const period = [{ to: 'FR', since: '2026-05-01', resumed: '2026-05-20' }]
    expect(serviceInterruption(period, 'FR', '2026-04-30')).toBeUndefined()
    expect(serviceInterruption(period, 'FR', '2026-05-01')).toBe('suspended')
    expect(serviceInterruption(period, 'FR', '2026-05-19')).toBe('suspended')
    expect(serviceInterruption(period, 'FR', '2026-05-20')).toBeUndefined()
    expect(quote('GB', 'IR', 'letter', 20, '2026-03-01').error).toBe('suspended')
    expect(quote('GB', 'SD', 'letter', 20, '2025-01-06').error).toBe('suspended')
  })
})
