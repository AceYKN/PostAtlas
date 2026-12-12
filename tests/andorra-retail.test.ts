import { expect, it } from 'vitest'
import { fixtureQuote as quote } from './fixtureClock'
import { quote as liveQuote } from '../packages/calculator'
const day = '2026-12-13'
const prices = (to: string, grams: number) =>
  quote('AD', to, 'letter', grams, day).rows.map((r) => r.price)
const card = (to: string) => quote('AD', to, 'card', 0, day).rows
const source =
  'https://www.correos.es/content/dam/correos/documentos/atc/tarifas/2026/Tarifas_Correos_2026_Andorra.pdf'
it('uses the Andorra-specific Correos document table, full PVP and inclusive boundaries', () => {
  const limits = [20, 50, 100, 500, 1000, 2000]
  // Correos pp.5–6. Ordinary and registered totals, not the flat-rate envelope prices.
  const controls = [
    [
      'AD',
      [
        [96, 574],
        [115, 593],
        [175, 653],
        [370, 848],
        [690, 1168],
        [745, 1223],
      ],
    ],
    [
      'DE',
      [
        [200, 715],
        [230, 745],
        [310, 825],
        [740, 1255],
        [1400, 1915],
        [2210, 2725],
      ],
    ],
    [
      'CN',
      [
        [210, 725],
        [260, 775],
        [430, 945],
        [1108, 1623],
        [2230, 2745],
        [3840, 4355],
      ],
    ],
    [
      'JP',
      [
        [265, 780],
        [300, 815],
        [500, 1015],
        [1108, 1623],
        [2230, 2745],
        [3840, 4355],
      ],
    ],
  ] as const
  for (const [to, expected] of controls) {
    expect(prices(to, 0)).toEqual([])
    expect(prices(to, 1)).toEqual(expected[0])
    for (const [i, max] of limits.entries()) {
      expect(prices(to, max)).toEqual(expected[i])
      expect(prices(to, max + 0.001)).toEqual(expected[i + 1] ?? [])
    }
    const [plain, registered] = quote('AD', to, 'letter', 20, day).rows
    for (const r of [plain, registered]) {
      expect(r.original).toContain('Correos')
      expect(r.source).toBe(source + (to === 'AD' ? '#page=5' : '#page=6'))
      expect(r.extra).toBe(0)
      expect(r.method).toBe('branch')
    }
    for (const weight of [20, 20.001, 50, 100, 500, 1000, 2000]) {
      for (const letter of quote('AD', to, 'letter', weight, day).rows) {
        expect(letter.format).toContain('Si ≤20 g: solo normalizadas (140–235 × 90–120 × ≤5 mm)')
        expect(letter.limit).toBeGreaterThanOrEqual(weight)
      }
    }
    expect(plain.service).toBe('plain')
    expect(registered.service).toBe('registered')
    expect(card(to)).toHaveLength(1)
    expect(card(to)[0]).toMatchObject({ price: expected[0][0], service: 'plain', limit: null })
    expect(card(to)[0].format).toContain('Correos')
    expect(card(to)[0].format).toContain('≤ 20 g')
  }
})
it('uses only the named, non-conflicting letter zones for the Spanish operator in Andorra', () => {
  const z1 =
      'AT BE BG CH CZ DE DK EE FI FO FR GB GG GI GL GR HR HU IE IS IT JE LI LT LU LV MC ME NL NO PL PT RO SE SI SK SM VA'.split(
        ' ',
      ),
    z2 =
      'AE AF AG AL AM AO AR AW AZ BA BB BD BF BH BI BJ BM BN BO BR BS BT BW BZ CD CF CG CI CL CM CN CO CR CU CV CW CY DJ DM DO DZ EC EG ER ET FJ GA GD GE GH GM GN GQ GT GW GY HK HN HT ID IL IN IQ JM JO KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LK LR LS LY MA MD MG MH ML MM MN MO MR MT MV MW MX MY MZ NC NE NG NI NP NR OM PA PE PG PH PK PS PW PY QA RW SA SB SC SD SG SL SN SO SR SS SV SY SZ TD TG TH TJ TL TM TN TO TT TV TW TZ UG UY UZ VC VE VN VU WS YE ZA ZM ZW'.split(
        ' ',
      ),
    z3 = 'AU CA JP NZ RU US'.split(' ')
  expect(new Set([...z1, ...z2, ...z3]).size).toBe(196)
  for (const [keys, first] of [
    [z1, [200, 715]],
    [z2, [210, 725]],
    [z3, [265, 780]],
  ] as const) {
    for (const to of keys) {
      expect(prices(to, 20)).toEqual(first)
      expect(card(to).map((r) => r.price)).toEqual([first[0]])
    }
  }
  for (const to of ['AL', 'BA', 'CY', 'MT', 'MD', 'AM', 'GE']) expect(prices(to, 20)).toEqual([210, 725])
  for (const to of ['ES', 'BY', 'MK', 'RS', 'TR', 'UA', 'IR', 'NA', 'IM', 'GS', 'IO']) {
    expect(prices(to, 20)).toEqual([])
    expect(card(to)).toEqual([])
  }
})
it('applies the operational review limit in Andorra without inferring a January price', () => {
  const at = (now: string) => liveQuote('AD', 'CN', 'letter', 20, undefined, new Date(now))
  expect(at('2026-12-12T20:08:00Z').rows).toEqual([])
  expect(at('2026-12-12T20:10:00Z').timing).toMatchObject({ kind: 'current', basis: 'observed' })
  expect(at('2026-12-31T22:59:59Z').rows).toHaveLength(2)
  expect(at('2026-12-31T23:00:00Z').rows).toEqual([])
  expect(quote('AD', 'AD', 'letter', 20, '2026-12-11').rows).toEqual([])
  expect(quote('AD', 'CN', 'card', 0, '2027-01-01').rows).toEqual([])
})
