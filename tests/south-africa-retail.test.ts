import { expect, it } from 'vitest'
import { bands, quote as liveQuote } from '../packages/calculator'
import { majorAmount } from '../packages/calculator/money'
import areas from '../packages/postal-data/areas.json'
import { fixtureQuote as quote } from './fixtureClock'

const date = '2026-12-13'
const brochure = 'https://www.postoffice.co.za/Questions/Postalrates.pdf#page='
const letter = (to: string, grams: number) => quote('ZA', to, 'letter', grams, date)
const postcard = (to: string, unused = 0) => quote('ZA', to, 'card', unused, date)
const southern = 'AO BW BI KM CD CG GA KE LS MG MW MU MZ NA RE RW SC SZ TZ ZM ZW'.split(' ')
const surface = ['BW', 'LS', 'MZ', 'SZ']
const missing =
  'AE AI AQ AS AW AX BH BL BQ BV CC CK CW CX DZ EH ER FK FM FO GG GI GL GP GS GU HM IL IM IO IQ IR JE JO KW KY LB LC MA MF MH MP MQ MR MS NC NF NU OM PF PM PN PR PS PW QA RU SA SH SJ SM SO SS SX TC TF TK TL TN TO TR UG UM VG WF YT'.split(
    ' ',
  )

it('ZA quotes only the small document and distinguishes the domestic registration total', () => {
  const domestic = letter('ZA', 50).rows
  expect(domestic).toMatchObject([
    {
      service: 'plain',
      original: 'Ordinary Mail · DL',
      proof: 'none',
      method: 'branch',
      price: 710,
      extra: 0,
      limit: 50,
      source: brochure + '6',
    },
    {
      service: 'registered',
      proof: 'signed',
      method: 'branch',
      price: 4955,
      extra: 0,
      limit: 50,
      source: brochure + '11',
    },
  ])
  expect(domestic.map((r) => majorAmount(r.price, 'ZAR'))).toEqual([7.1, 49.55])
  for (const row of domestic) expect(row.format).toBe('DL · 140 × 90 – 235 × 120 mm · ≤ 5 mm')
  expect(letter('ZA', 0).error).toBe('invalid')
  expect(quote('CV', 'CV', 'letter', 20, date).rows[0].proof).toBe('none')
  expect(quote('SN', 'SN', 'letter', 20, date).rows.find((r) => r.service === 'registered')?.proof).toBe(
    'depends',
  )
})

it('ZA prices each explicitly mapped airmail and only four surface exceptions through 50 g', () => {
  let n = 0
  for (const to of Object.keys(areas)) {
    if (missing.includes(to)) {
      expect(bands('ZA', to)).toEqual([])
      expect(letter(to, 10)).toMatchObject({ rows: [], error: 'unpriced' })
      expect(postcard(to)).toMatchObject({ rows: [], error: 'unpriced' })
      continue
    }
    n++
    expect(bands('ZA', to)).toEqual([50])
    const local = to === 'ZA'
    const sea = surface.includes(to)
    const expectedLetter = local
      ? [
          ['plain', 710],
          ['registered', 4955],
        ]
      : sea
        ? [
            ['sea', 1090],
            ['air', 1295],
          ]
        : [['air', southern.includes(to) ? 1295 : 1680]]
    const expectedCard = local
      ? [['plain', 710]]
      : sea
        ? [
            ['sea', 873],
            ['air', 1435],
          ]
        : [['air', 1435]]
    for (const g of [0.000001, 1, 10, 20, 49.999, 50]) {
      const rows = letter(to, g).rows
      expect(rows.map((r) => [r.service, r.price])).toEqual(expectedLetter)
      if (!local)
        for (const row of rows) {
          expect(row.format).toBe('≤ 235 × 120 × 5 mm')
          expect(row.source).toBe(brochure + '19')
          expect(row.method).toBe(row.service === 'sea' ? 'branch' : 'box')
          expect(row.proof).toBe('none')
        }
    }
    for (const g of [50.000001, 51, 250, 300, 1000])
      expect(letter(to, g)).toMatchObject({ rows: [], error: 'unpriced' })
    const cards = postcard(to).rows
    expect(cards.map((r) => [r.service, r.price])).toEqual(expectedCard)
    const condition = local
      ? 'DL · 140 × 90 – 235 × 120 mm · ≤ 0.295 mm · ≤ 10 g'
      : '≤ 235 × 120 mm · ≤ 10 g'
    for (const row of cards) {
      expect(row).toMatchObject({
        limit: null,
        format: condition,
        original: '≤ 10 g',
        source: brochure + (local ? '8' : '19'),
        extra: 0,
      })
    }
    // The UI's previous letter weight never replaces the visible card condition.
    expect(postcard(to, 10).rows).toEqual(cards)
    expect(postcard(to, 10.001).rows).toEqual(cards)
  }
  expect(n).toBe(173)
})

it('ZA does not assign parcel zones, conflicting entries, withdrawn services or unknown dates', () => {
  for (const c of 'AE IR IQ DZ BH JO KW LB ER MA MR OM QA SA TN TR RU IL SO UG TO SH ZZ'.split(' ')) {
    expect(letter(c, 20)).toMatchObject({ rows: [], error: 'unpriced' })
    expect(postcard(c)).toMatchObject({ rows: [], error: 'unpriced' })
  }
  for (const to of ['CN', 'CA', 'BR', 'NG', 'GH', 'US', 'JP', 'DE', 'HK'])
    expect(letter(to, 20).rows.map((r) => r.price)).toEqual([1680])
  for (const to of ['KE', 'MU', 'BI', 'CD', 'CG', 'NA'])
    expect(letter(to, 20).rows.map((r) => r.price)).toEqual([1295])
  const now = (s: string) => liveQuote('ZA', 'CN', 'letter', 20, undefined, new Date(s))
  expect(now('2026-12-13T04:01:38.630Z').rows).toEqual([])
  expect(now('2026-12-13T04:01:38.631Z').timing).toMatchObject({
    kind: 'current',
    postingDay: '2026-12-13',
  })
  expect(quote('ZA', 'CN', 'letter', 20, '2026-03-31').rows).toEqual([])
  expect(quote('ZA', 'CN', 'letter', 20, '2026-04-01').timing).toMatchObject({
    kind: 'historical',
    effectiveFrom: '2026-04-01',
    effectiveThrough: '2027-03-31',
  })
  expect(quote('ZA', 'CN', 'letter', 20, '2026-12-31').timing).toMatchObject({ kind: 'scheduled' })
  expect(now('2026-12-31T21:59:59.999Z').rows).toHaveLength(1)
  expect(now('2026-12-31T22:00:00Z').rows.map((r) => r.price)).toEqual([1680])
  expect(quote('ZA', 'BW', 'letter', 50, '2027-01-12').rows.map((r) => r.price)).toEqual([1090, 1295])
  expect(quote('ZA', 'IL', 'letter', 50, '2027-01-12').rows).toEqual([])
  expect(now('2027-01-12T21:59:59.999Z').timing).toMatchObject({
    kind: 'current',
    postingDay: '2027-01-12',
    effectiveThrough: '2027-03-31',
  })
  expect(now('2027-01-12T22:00:00Z')).toMatchObject({
    rows: [],
    timing: { reason: 'recheck-required' },
  })
  expect(now('2027-03-31T22:00:00Z').timing).toMatchObject({ reason: 'official-end' })
})
