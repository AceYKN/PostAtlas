import { majorAmount, tariffAmount } from '../packages/calculator/money'
import { exchange } from '../packages/calculator/fx'
import { it, expect, describe } from 'vitest'
import { fixtureQuote as quote } from './fixtureClock'
import { operators, serviceInterruption } from '../packages/calculator'
const prices = (a: string, b: string, g: number) =>
  quote(a, b, 'letter', g, '2026-12-13').rows.map((row) => row.price)
describe('tariff currency units', () => {
  it('preserves existing zero and two decimal scales, including display-only rounding', () => {
    for (const code of ['JPY', 'KRW', 'ISK']) expect(majorAmount(125, code)).toBe(125)
    expect(majorAmount(125, 'USD')).toBe(1.25)
    expect(tariffAmount(125, 'USD', 'en-US')).toContain('1.25')
    expect(tariffAmount(500, 'TWD', 'en-US')).toMatch(/5$/)
  })
  it('shows the third digit and retains it during exchange', () => {
    for (const code of ['BHD', 'JOD', 'KWD', 'OMR']) {
      expect(majorAmount(425, code)).toBe(0.425)
      expect(tariffAmount(425, code, 'en-US')).toContain('0.425')
    }
    const date = '2026-12-13'
    const rates = { BHD: { date, rate: 0.5 }, USD: { date, rate: 1 } }
    expect(exchange('BHD', 'USD', 425, 'en-US', rates)?.display).toContain('0.85')
    expect(exchange('USD', 'BHD', 85, 'en-US', rates)?.display).toContain('0.425')
  })
})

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
    expect(quote('JP', 'DE', 'card', 0, '2026-12-13').rows.map((r) => r.price)).toEqual([90, 100]))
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

describe('La Poste 2026: stamped Lettre internationale, not domestic Lettre verte suivie', () => {
  it('quotes a ≤20 g international postcard and preserves the domestic tariff and date gates', () => {
    const card = (to: string, date: string) => quote('FR', to, 'card', 0, date).rows
    expect(card('FR', '2026-12-31').map((r) => r.price)).toEqual([152])
    for (const to of ['DE', 'US', 'CN']) {
      for (const date of ['2026-01-01', '2026-12-31']) {
        expect(card(to, date)).toMatchObject([
          { service: 'plain', price: 225, source: 'https://www.laposte.fr/tarifs-postaux-etranger' },
        ])
      }
      expect(card(to, '2025-12-31')).toEqual([])
      expect(card(to, '2027-01-01')).toMatchObject([
        { service: 'plain', price: 245, source: 'https://www.laposte.fr/tarifs-postaux-etranger' },
      ])
    }
  })
  it('prices each inclusive retail weight and its next fraction without repricing tracked mail', () => {
    const cases = [
      [20, [225, 505]],
      [100, [485, 765]],
      [250, [1165, 1445]],
      [500, [1660, 1940]],
      [1000, [3170, 3450]],
      [2000, [3170]],
    ] as const
    for (const to of ['DE', 'US', 'CN']) {
      let lower = 0
      for (const [limit, amounts] of cases) {
        for (const weight of [lower + 0.01, limit]) {
          const rows = quote('FR', to, 'letter', weight, '2026-12-31').rows
          expect(rows.map((r) => r.price)).toEqual(amounts)
          expect(rows[0]).toMatchObject({ service: 'plain', limit })
          if (amounts.length > 1) expect(rows[1].service).toBe('tracked')
        }
        lower = limit
      }
      expect(quote('FR', to, 'letter', 2000.01, '2026-12-31').error).toBe('outside')
    }
  })
  it('does not charge the world rate to Andorra, Monaco or French overseas departments', () => {
    for (const to of ['AD', 'MC', 'GP', 'MQ', 'GF', 'RE', 'YT']) {
      for (const kind of ['card', 'letter'] as const)
        expect(quote('FR', to, kind, 20, '2026-12-31').error).toBe('unpriced')
    }
  })
})
