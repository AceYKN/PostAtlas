import { expect, it } from 'vitest'
import { quote as liveQuote } from '../packages/calculator'
import { fixtureQuote as quote } from './fixtureClock'

const day = '2026-12-13'
const prices = (to: string, g: number) => quote('GR', to, 'letter', g, day).rows.map((r) => r.price)

// ELTA table order below: ordinary Economy, ordinary Standard/Priority,
// tracked Standard/Priority and registered Standard/Priority (full prices).
it('keeps Greece in the small-letter columns, not C4 or small packets', () => {
  for (const [to, first, second] of [
    ['GR', [120, 220, 240, 500], [170, 270, 290, 550]],
    ['AL', [200, 300, 600, 650], [250, 350, 650, 700]],
    ['CN', [250, 400, 700, 750], [350, 450, 750, 800]],
  ] as const) {
    expect(prices(to, 0)).toEqual([])
    expect(prices(to, 0.001)).toEqual(first)
    expect(prices(to, 20)).toEqual(first)
    expect(prices(to, 20.001)).toEqual(second)
    expect(prices(to, 50)).toEqual(second)
    expect(prices(to, 50.001)).toEqual([])
    expect(prices(to, 250)).toEqual([])
    expect(prices(to, 500)).toEqual([])
  }
  for (const to of 'AL AT BE MK BG FR DE DK CH EE GB IE ES IT HR CY LV LT LU NO NL HU PL PT RO SK SI SE CZ FI'.split(
    ' ',
  )) {
    expect(prices(to, 20)).toEqual([200, 300, 600, 650])
  }
  // Small European countries are *not* automatically Zone 1.
  for (const to of 'IS LI MT RS AD SM MC VA GG JE GI FO BA TR HK CN KR KW JP CA US'.split(' ')) {
    expect(prices(to, 20)).toEqual([250, 400, 700, 750])
  }
})
it('adds ELTA services once and keeps Priority handling separate from Economy', () => {
  for (const to of ['GR', 'DE', 'CN']) {
    const [economy, priority, tracked, registered] = quote('GR', to, 'letter', 20, day).rows
    expect(economy).toMatchObject({ service: 'economy', method: 'branch', extra: 0 })
    expect(priority).toMatchObject({ service: 'priority', method: 'box', extra: 0 })
    expect(tracked).toMatchObject({
      service: 'tracked',
      method: 'branch',
      extra: to === 'GR' ? 20 : 300,
    })
    expect(registered).toMatchObject({
      service: 'registered',
      method: 'branch',
      extra: to === 'GR' ? 280 : 350,
    })
    for (const r of [tracked, registered]) {
      expect(r.price - r.extra).toBe(priority.price)
      expect(r.extraSource).toContain('https://media.elta.gr/')
    }
  }
})
it('gives unenclosed international postcards the first Zone 1 Economy unit, not the Zone 2 letter', () => {
  // Customer charter §B2.1.2: unlike ordinary Economy letters, cards can go in a mailbox.
  const destinations =
    'AD AE AF AG AI AL AM AO AR AS AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BQ BR BS BT BW BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IS IT JE JM JO JP KE KG KH KI KM KN KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NG NI NL NO NP NR NU NZ PA PE PF PG PH PK PL PM PN PR PT PW PY QA RE RO RS RW SA SB SC SE SG SH SI SK SL SM SN SR ST SV SX SZ TC TD TG TH TJ TK TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS YT ZA ZM ZW'.split(
      ' ',
    )
  expect(new Set(destinations).size).toBe(221)
  for (const to of destinations) {
    const card = quote('GR', to, 'card', 0, day).rows
    expect(card).toHaveLength(1)
    expect(card[0]).toMatchObject({ price: 200, service: 'plain', method: 'box', extra: 0, limit: null })
    expect(prices(to, 50)).toHaveLength(4)
  }
  expect(quote('GR', 'GR', 'card', 0, day).rows).toEqual([])
  for (const to of 'RU BY SY CU OM IR IO GS KP AQ UM SD TF YE'.split(' ')) {
    expect(prices(to, 20)).toEqual([])
    expect(quote('GR', to, 'card', 0, day).rows).toEqual([])
  }
  for (const when of ['2026-12-11', '2027-01-01']) {
    expect(quote('GR', 'CN', 'letter', 20, when).rows).toEqual([])
    expect(quote('GR', 'CY', 'card', 0, when).rows).toEqual([])
  }
})

it('keeps the price-list date separate from the route snapshot and editorial recheck deadline', () => {
  const now = new Date('2026-12-12T20:20:00Z')
  const at = (instant: Date, date?: string) => liveQuote('GR', 'CN', 'letter', 20, date, instant)
  expect(at(now).rows.map((r) => r.price)).toEqual([250, 400, 700, 750])
  expect(at(now).timing).toMatchObject({
    basis: 'published',
    kind: 'current',
    effectiveFrom: '2023-07-27',
    postingDay: '2026-12-12',
  })
  expect(at(new Date('2026-12-12T20:01:00Z')).rows).toEqual([])
  expect(at(now, '2026-12-11').rows).toEqual([])
  expect(at(now, '2026-12-13').rows).toEqual([])
  expect(at(new Date('2026-12-31T21:59:59Z')).rows).toHaveLength(4)
  expect(at(new Date('2026-12-31T22:00:00Z')).rows).toEqual([])
})
