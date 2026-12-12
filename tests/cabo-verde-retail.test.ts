import { expect, it } from 'vitest'
import { bands, quote as liveQuote } from '../packages/calculator'
import { majorAmount } from '../packages/calculator/money'
import areas from '../packages/postal-data/areas.json'
import { fixtureQuote as quote } from './fixtureClock'

const day = '2026-12-13'
const page =
  'https://correios.cv/static/managed/2025/02/26/TARIFA_PRODUTOS_E_SERVI%C3%87OS_CORREIOS_DE_CABO_VERDE_V_01112024_Hr629Ob.pdf#page=1'
const letter = (to: string, g: number) => quote('CV', to, 'letter', g, day)
const table = [
  [20, 40, 60],
  [100, 90, 180],
  [250, 270, 560],
  [500, 320, 650],
  [1000, 550, 1100],
  [2000, 880, 1940],
] as const
it('CV bills the six Normal letter tiers, independent of the delivery time groups', () => {
  for (const to of ['CV', 'PT', 'ES', 'CN', 'CI', 'DE', 'US', 'AO', 'HK', 'KR', 'KP']) {
    expect(bands('CV', to)).toEqual(table.map(([g]) => g))
    let previous = 0
    for (const [limit, local, international] of table) {
      const amount = to === 'CV' ? local : international
      for (const g of [previous + 0.001, previous + 1, limit - 0.001, limit]) {
        const result = letter(to, g)
        expect(result.rows).toMatchObject([
          { service: 'plain', price: amount * 100, extra: 0, limit, method: 'branch', source: page },
        ])
        expect(majorAmount(result.rows[0].price, 'CVE')).toBe(amount)
      }
      previous = limit
    }
    for (const g of [2000.001, 2001]) expect(letter(to, g)).toMatchObject({ rows: [], error: 'outside' })
  }
  expect(letter('CV', 0).error).toBe('invalid')
})

it('CV only maps named destination options and never infers a bare card or registration fee', () => {
  const missing =
    'AI AQ AS AW AX BL BQ BV CC CK CW CX EH FK GF GG GP GS GW HM IM IO JE KY MF MH MP MQ MS NC NF NU PF PL PM PN RE SH SJ SX TC TF TK UM VG VI WF YT'.split(
      ' ',
    )
  for (const to of Object.keys(areas)) {
    expect(quote('CV', to, 'card', 0, day)).toMatchObject({ rows: [], error: 'unpriced' })
    if (missing.includes(to)) {
      expect(letter(to, 20)).toMatchObject({ rows: [], error: 'unpriced' })
      expect(bands('CV', to)).toEqual([])
      continue
    }
    expect(letter(to, 20).rows.map((r) => r.price)).toEqual([to === 'CV' ? 4000 : 6000])
    expect(letter(to, 20.000001).rows.map((r) => r.price)).toEqual([to === 'CV' ? 9000 : 18000])
  }
  expect(Object.keys(areas).filter((to) => to !== 'CV' && letter(to, 20).rows.length)).toHaveLength(200)
  for (const to of ['KX', 'XK', 'IC', 'ZZ']) expect(letter(to, 20).error).toBe('unpriced')
  expect(letter('CI', 20).rows[0].price).toBe(6000)
})

it('CV separates the PDF start, publication date, actual observation and local review deadline', () => {
  const at = (s: string) => liveQuote('CV', 'PT', 'letter', 20, undefined, new Date(s))
  expect(quote('CV', 'PT', 'letter', 20, '2024-10-31').rows).toEqual([])
  expect(quote('CV', 'PT', 'letter', 20, '2024-11-01').timing).toMatchObject({
    basis: 'published',
    effectiveFrom: '2024-11-01',
    kind: 'historical',
  })
  expect(at('2026-12-12T21:39:14.694Z').rows).toEqual([])
  expect(at('2026-12-12T21:39:14.695Z').timing).toMatchObject({
    basis: 'published',
    kind: 'current',
    postingDay: '2026-12-12',
  })
  expect(quote('CV', 'PT', 'letter', 20, '2026-12-14').rows).toEqual([])
  expect(at('2027-01-01T00:59:59Z').rows).toHaveLength(1)
  expect(at('2027-01-01T01:00:00Z').rows).toEqual([])
})
