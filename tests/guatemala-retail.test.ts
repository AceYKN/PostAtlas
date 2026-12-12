import { expect, it } from 'vitest'
import { quote as liveQuote } from '../packages/calculator'
import { fixtureQuote as quote } from './fixtureClock'

const day = '2026-12-13'
const rows = (to: string, g: number, card = false) =>
  quote('GT', to, card ? 'card' : 'letter', g, day).rows
const prices = (to: string, g: number) => rows(to, g).map((r) => r.price / 100)
const pdf = 'https://correos.gob.gt/wp-content/uploads/2025/06/Tarifario-Descargar.pdf'

it('GT Local/Nacional: only the common ≤20 g tier, registration separate from acknowledgment', () => {
  for (const g of [0.001, 1, 19.999, 20]) {
    expect(prices('GT', g)).toEqual([1, 10])
    expect(rows('GT', g).map((r) => [r.service, r.extra, r.limit])).toEqual([
      ['plain', 0, 20],
      ['registered', 900, 20],
    ])
    expect(rows('GT', g)[1]?.extraSource).toBe(pdf + '#page=2')
  }
  for (const g of [0, 20.001, 21, 50, 2000]) expect(prices('GT', g)).toEqual([])
  expect(rows('GT', 0, true).map((r) => [r.service, r.price, r.extra, r.format])).toEqual([
    ['plain', 100, 0, '≤ 20 g'],
    ['registered', 1000, 900, '≤ 20 g'],
  ])
})
it('GT applies the inclusive international price only once across all verified tiers and destinations', () => {
  const limits = [20, 50, 100, 250, 500, 1000, 2000]
  // Article 2 bases for the undisputed contiguous tiers, independently recomputed with Q17.
  const groups = [
    ['CR HN NI PA SV', [11, 11, 15, 34]],
    ['AR BO BR CA CL CO CU DO EC PE PY US UY', [14, 14, 42, 84, 147]],
    [
      'BE CH CN DE DK ES FR GB HK IE IN IT JP MY NL PH PT RS SE SG TH VN',
      [17, 30, 53, 124, 188, 303, 585],
    ],
  ] as const
  const seen = new Set<string>()
  for (const [codes, bases] of groups)
    for (const to of codes.split(' ')) {
      seen.add(to)
      expect(prices(to, 20)).toEqual([bases[0] + 17])
      expect(prices(to, 21)).toEqual([bases[1] + 17])
      for (const [i, base] of bases.entries()) {
        const hi = limits[i]!,
          lo = i ? limits[i - 1]! : 0
        for (const g of [lo + 0.001, hi]) {
          const got = rows(to, g)
          expect(got).toHaveLength(1)
          expect(got[0]).toMatchObject({
            price: (base + 17) * 100,
            extra: 0,
            method: 'branch',
            source: pdf + '#page=1',
            limit: hi,
            service: 'registered',
          })
        }
      }
      expect(rows(to, limits[bases.length - 1]! + 0.001)).toEqual([])
      expect(rows(to, 0, true)).toMatchObject([
        {
          price: (bases[0] + 17) * 100,
          service: 'registered',
          format: '≤ 20 g',
          limit: null,
          extra: 0,
          source: pdf + '#page=1',
        },
      ])
    }
  expect(seen.size).toBe(40)
})
it('GT does not bridge disputed cells, anonymous regions, or destinations missing from the named list', () => {
  for (const g of [250.001, 251, 500, 501, 2000]) expect(prices('PA', g)).toEqual([])
  for (const g of [500.001, 501, 1000, 1001, 2000]) expect(prices('US', g)).toEqual([])
  for (const to of ['KR', 'KP', 'MX', 'BZ', 'MO', 'TW', 'CW', 'PR', 'AU', 'GG', 'ZZ']) {
    expect(prices(to, 20)).toEqual([])
    expect(rows(to, 0, true)).toEqual([])
  }
  expect(prices('JP', 2000)).toEqual([602])
  expect(prices('CN', 2000.001)).toEqual([])
})

it('GT separates unverified weights from proven product limits, including the last published row', () => {
  for (const [to, upper] of [
    ['GT', 20],
    ['PA', 250],
    ['US', 500],
    ['CN', 2000],
  ] as const) {
    expect(rows(to, upper).length).toBeGreaterThan(0)
    for (const grams of [upper + 0.001, upper + 1, 2001]) {
      expect(quote('GT', to, 'letter', grams, day)).toMatchObject({ rows: [], error: 'unpriced' })
    }
  }
  expect(quote('GT', 'MX', 'letter', 21, day).error).toBe('unpriced')
  expect(quote('GT', 'GT', 'letter', 0, day).error).toBe('invalid')
  expect(quote('MT', 'MT', 'letter', 2001, day).error).toBe('outside')
})

it('GT uses the observation timestamp and local review cutoff; no assumed publication day', () => {
  const at = (s: string) => liveQuote('GT', 'CN', 'letter', 20, undefined, new Date(s))
  expect(at('2026-12-12T20:42:00Z').rows).toEqual([])
  expect(at('2026-12-12T20:43:00Z').timing).toMatchObject({ kind: 'current', basis: 'observed' })
  expect(at('2027-01-01T05:59:59Z').rows).toHaveLength(1)
  expect(at('2027-01-01T06:00:00Z').rows).toEqual([])
  expect(quote('GT', 'GT', 'letter', 20, '2026-12-11').rows).toEqual([])
})
