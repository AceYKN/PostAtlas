import { majorAmount, tariffAmount } from '../packages/calculator/money'
import { chinaTariff } from '../packages/calculator/chinaReference'
import { rateBook } from '../packages/schema'
import cnGuide from '../packages/postal-data/CN-guide.json'
import audit from '../packages/postal-data/audit.json'
import { exchange } from '../packages/calculator/fx'
import { it, expect, describe } from 'vitest'
import { fixtureQuote as quote, snapshotClock } from './fixtureClock'
import {
  bands,
  operators,
  quote as liveQuote,
  referenceTariffs,
  serviceInterruption,
} from '../packages/calculator'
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

describe('China Post · domestic printed matter only', () => {
  const day = '2026-12-13'
  const printed = (g: number) => quote('CN', 'CN', 'printed', g, day)
  const byService = (g: number) =>
    Object.fromEntries(printed(g).rows.map((row) => [row.service, row.price]))
  it('charges one registration fee, with every started 100 g counted', () => {
    for (const [g, local, other] of [
      [0.001, 80, 120],
      [100, 80, 120],
      [100.01, 100, 160],
      [200, 100, 160],
      [200.001, 120, 200],
      [5000, 1060, 2080],
    ] as const) {
      expect(byService(g)).toEqual({
        localPrinted: local,
        otherPrinted: other,
        localPrintedReg: local + 300,
        otherPrintedReg: other + 300,
      })
    }
    for (const r of printed(101).rows) {
      expect(r).toMatchObject({
        method: 'branch',
        source: cnGuide.domestic,
        extraSource: cnGuide.terms,
        limit: 200,
        extra: r.service.endsWith('Reg') ? 300 : 0,
        proof: r.service.endsWith('Reg') ? 'depends' : 'none',
      })
    }
  })
  it('checks all 50 steps, rejecting invalid readings without treating the scope as an acceptance limit', () => {
    const weights = Array.from({ length: 50 }, (_, i) => (i + 1) * 100)
    expect(bands('CN', 'CN', day, snapshotClock, 'printed')).toEqual(weights)
    for (const [i, grams] of weights.entries()) {
      const rates = byService(grams)
      expect(rates.localPrinted).toBe(80 + i * 20)
      expect(rates.otherPrinted).toBe(120 + i * 40)
      expect(byService(grams - 99.99)).toEqual(rates)
    }
    for (const g of [0, -1, NaN, Infinity]) expect(printed(g)).toEqual({ rows: [], error: 'invalid' })
    expect(printed(5000.01)).toEqual({ rows: [], error: 'unpriced' })
    const expired = new Date(audit.origins.CN.recheck + 'T16:00:00Z')
    expect(liveQuote('CN', 'CN', 'printed', 100, undefined, expired)).toMatchObject({
      error: 'unpriced',
      rows: [],
      timing: { kind: 'unavailable' },
    })
    expect(bands('CN', 'CN', undefined, expired, 'printed')).toEqual([])
  })
  it('does not mix products, regions, suspended routes, references or foreign letter engines', () => {
    expect(prices('CN', 'CN', 101)).toEqual([520, 800, 820, 1100])
    expect(quote('CN', 'CN', 'card', 101, day).rows.map((r) => r.price)).toEqual([80])
    expect(bands('CN', 'CN', day, snapshotClock).at(-1)).toBe(2000)
    for (const [from, to] of [
      ['CN', 'TW'],
      ['CN', 'HK'],
      ['CN', 'MO'],
      ['CN', 'JP'],
      ['CN', 'RU'],
      ['GB', 'GB'],
      ['GB', 'SO'],
      ['DE', 'DE'],
      ['JP', 'CN'],
      ['NG', 'NG'],
    ] as const) {
      expect(quote(from, to, 'printed', 20, day)).toEqual({ rows: [], error: 'unpriced' })
      expect(bands(from, to, day, snapshotClock, 'printed')).toEqual([])
      expect(referenceTariffs(from, to, 'printed', 20, day, snapshotClock)).toBeUndefined()
    }
    expect(chinaTariff('JP', 'printed', 20, day, snapshotClock)).toBeUndefined()
  })
  it('rejects malformed printed matter rules before matching tariffs', () => {
    const rule = operators.CN.rules.find((r) => r.kind === 'printed')!
    for (const bad of [
      { to: 'foreign' },
      { kind: undefined },
      { service: 'localLetter' },
      { card: 80 },
      { airPer10: 50 },
    ])
      expect(
        rateBook.safeParse({ ...operators.CN, rules: [...operators.CN.rules, { ...rule, ...bad }] })
          .success,
      ).toBe(false)
  })
})

describe('Japan Post measured international paper envelopes', () => {
  const observed = new Date('2026-12-17T03:00Z')
  const square = { length: 150, width: 150, thickness: 2, greeting: true }
  const price = (grams: number, env = square, to = 'DE') =>
    liveQuote('JP', to, 'letter', grams, undefined, observed, env).rows
  const air = (grams: number, env = square, to = 'DE') =>
    price(grams, env, to).find((row) => row.service === 'air')
  it('uses the greeting exception only through 25 g; surface never uses the greeting tariff', () => {
    expect(price(25).map((r) => r.price)).toEqual([140, 600])
    expect(air(25)).toMatchObject({ limit: 25, method: 'branch' })
    for (const grams of [25, 26, 51]) {
      expect(price(grams).some((r) => r.method === 'box')).toBe(false)
      expect(price(grams).find((r) => r.service === 'registered')?.method).toBe('desk')
    }
    expect(air(26, { ...square, width: 100 })).toMatchObject({ method: 'box' })
    for (const grams of [25.001, 26, 50]) {
      expect(price(grams).map((r) => r.price)).toEqual([190, 280, 740])
      expect(air(grams)).toMatchObject({ limit: 50 })
    }
    expect(air(50.01)).toMatchObject({ price: 420, limit: 100 })
    const ordinary = { ...square, greeting: false }
    expect(air(25, ordinary)).toMatchObject({ price: 280, limit: 50 })
    expect(price(25, ordinary).find((r) => r.service === 'sea')).toMatchObject({ price: 120, limit: 25 })
    expect(air(26, { ...square, length: 120, width: 235, thickness: 10 })).toMatchObject({ price: 220 })
    expect(air(26, { ...square, length: 120, width: 235, thickness: 10.1 })).toMatchObject({
      price: 280,
    })
  })
  it('honours all five air zones and refuses malformed or out-of-scope measurements', () => {
    expect(['CN', 'SG', 'DE', 'US', 'BR'].map((to) => air(26, square, to)?.price)).toEqual([
      230, 230, 280, 280, 320,
    ])
    for (const bad of [
      { length: 0 },
      { width: NaN },
      { length: 601 },
      { length: 600, width: 300 },
      { width: 89 },
      { thickness: 0 },
    ]) {
      expect(price(25, { ...square, ...bad })).toEqual([])
    }
    expect(price(25, square, 'JP')).toEqual([])
    expect(liveQuote('JP', 'DE', 'card', 25, undefined, observed, square).rows).toEqual([])
    expect(liveQuote('JP', 'DE', 'letter', 25, undefined, snapshotClock, square).rows).toEqual([])
    expect(liveQuote('JP', 'DE', 'letter', 26, '2027-02-01', observed, square).rows).toEqual([])
    expect(
      liveQuote('JP', 'DE', 'letter', 26, undefined, new Date('2027-01-31T15:00Z'), square).rows,
    ).toEqual([])
  })
})

describe('Deutsche Post consumer format change at Berlin midnight', () => {
  const midnight = new Date('2026-12-31T23:00:00.000Z')
  const before = new Date(+midnight - 1)
  const letter = (to: string, g: number, dims?: [number, number, number]) =>
    liveQuote(
      'DE',
      to,
      'letter',
      g,
      undefined,
      midnight,
      dims && { length: dims[0], width: dims[1], thickness: dims[2], documents: true },
    )
  it('selects the observed edition, separates product names, and retains the December replay', () => {
    expect(liveQuote('DE', 'CN', 'letter', 501, undefined, before).rows[0]).toMatchObject({
      price: 650,
      original: 'Maxibrief',
    })
    expect(liveQuote('DE', 'CN', 'letter', 501, '2027-01-01', before).timing?.kind).toBe('scheduled')
    expect(liveQuote('DE', 'CN', 'letter', 501, '2026-12-31', midnight).rows[0].price).toBe(650)
    expect(liveQuote('DE', 'CN', 'letter', 20, '2027-01-29', midnight).rows).toEqual([])
    expect(bands('DE', 'DE', undefined, midnight)).toEqual([20, 50, 1000, 2000])
    expect(bands('DE', 'CN', undefined, midnight)).toEqual([20, 50, 500, 1000])
    for (const [grams, domestic, abroad] of [
      [20, 115, 145],
      [20.01, 125, 210],
      [50, 125, 210],
      [50.01, 235, 380],
      [500, 235, 380],
      [500.01, 235, 680],
      [1000, 235, 680],
    ]) {
      expect(letter('DE', grams).rows.map((r) => r.price)).toEqual([
        domestic,
        domestic + 235,
        domestic + 265,
      ])
      expect(letter('CN', grams).rows.map((r) => r.price)).toEqual([abroad, abroad + 395])
    }
    expect(letter('CN', 1000.01).rows).toEqual([])
    expect(letter('DE', 2000).rows[0]).toMatchObject({ original: 'Maxibrief', price: 500 })
    expect(letter('DE', 2000.01).rows).toEqual([])
    for (const [to, expected] of [
      ['DE', 115],
      ['CN', 145],
    ] as const)
      expect(liveQuote('DE', to, 'card', 0, undefined, midnight).rows[0]).toMatchObject({
        original: 'Postkarte',
        price: expected,
        limit: null,
      })
  })
  it('uses the cheapest format that fits; rotates envelopes, checks minima, thickness and proportions', () => {
    for (const [to, dims, name, minor] of [
      ['CN', [140, 100, 5], 'Standardbrief', 145],
      ['CN', [90, 140, 5.01], 'Kompaktbrief', 210],
      ['CN', [140, 101, 5], 'Midibrief', 380],
      ['CN', [381, 305, 20], 'Midibrief', 380],
      ['CN', [381, 305, 20.001], 'Großbrief', 680],
      ['CN', [381, 305, 30], 'Großbrief', 680],
      ['DE', [100, 70, 1], 'Kompaktbrief', 125],
      ['DE', [353, 250, 30], 'Großbrief', 235],
      ['DE', [354, 250, 30], 'Maxibrief', 500],
    ] as [string, [number, number, number], string, number][]) {
      expect(letter(to, 20, dims).rows[0]).toMatchObject({ original: name, price: minor })
    }
    for (const [to, dims] of [
      ['CN', [139, 99, 1]],
      ['CN', [381.01, 305, 1]],
      ['DE', [100, 69, 5]],
      ['DE', [381, 305, 30.01]],
    ] as [string, [number, number, number]][])
      expect(letter(to, 20, dims).error).toBe('outside')
    expect(letter('CN', 20, [NaN, 90, 10]).error).toBe('invalid')
    expect(letter('CN', 20, [140, 90, 0]).error).toBe('invalid')
    expect(
      liveQuote('DE', 'CN', 'letter', 20, undefined, before, {
        length: 140,
        width: 90,
        thickness: 1,
        documents: true,
      }).rows,
    ).toEqual([])
  })
})
