import { expect, it } from 'vitest'
import { bands, quote as liveQuote } from '../packages/calculator'
import { majorAmount, tariffAmount } from '../packages/calculator/money'
import areas from '../packages/postal-data/areas.json'
import evidence from '../docs/tariff-evidence/uganda-2026-12-13.json'
import { fixtureQuote as quote, snapshotClock } from './fixtureClock'

const day = '2026-12-13'
const letter = (to: string, g: number) => quote('UG', to, 'letter', g, day)
const unknown = { rows: [], error: 'unpriced' }

it('UG uses the first 20 g and displays whole shillings, not a parcel or additional fee', () => {
  for (const [routes, amount] of [
    ['UG', 2122],
    ['KE RW TZ', 4243],
    ['CN JP KR DE GB CI CL CD CG', 4788],
    ['CA US TH NG HK MO', 5657],
    ['AU IS FJ BB BT TC TV UY', 6365],
  ] as const) {
    for (const to of routes.split(' ')) {
      for (const g of [0.001, 1, 10, 19.999, 20]) {
        const { rows } = letter(to, g)
        expect(rows).toMatchObject([
          {
            service: 'plain',
            method: 'branch',
            price: amount * 100,
            extra: 0,
            limit: 20,
            proof: 'none',
            source: evidence.sources.tariff.url,
          },
        ])
        expect(majorAmount(rows[0].price, 'UGX')).toBe(amount)
        expect(tariffAmount(rows[0].price, 'UGX', 'en').replace(/\D/g, '')).toBe(String(amount))
      }
    }
  }
  for (const g of [0, -1, NaN, Infinity]) expect(letter('UG', g).error).toBe('invalid')
})

it('UG replays letter zones in printed order and leaves unmatched rows, cards and heavier letters unknown', () => {
  const expected = new Map<string, number>()
  expect(evidence.letterRows).toHaveLength(206)
  for (const row of evidence.letterRows) {
    expect(row).toMatch(/^(?:[A-Z]{2}|-):[1-4]$/)
    const [to, zone] = row.split(':')
    if (to === '-') continue
    expect(Object.hasOwn(areas, to)).toBe(true)
    expect(expected.has(to)).toBe(false)
    expected.set(to, evidence.first20gUGX.internationalByZone[Number(zone) - 1])
  }
  expect(expected.size).toBe(176)
  expect(expected.has('UG')).toBe(false)
  expected.set('UG', evidence.first20gUGX.domestic)
  for (const to of Object.keys(areas)) {
    expect(quote('UG', to, 'card', 0, day)).toEqual(unknown)
    const amount = expected.get(to)
    expect(bands('UG', to, day, snapshotClock)).toEqual(amount ? [20] : [])
    if (!amount) {
      expect(letter(to, 20)).toEqual(unknown)
      continue
    }
    expect(letter(to, 20).rows.map((r) => r.price)).toEqual([amount * 100])
    for (const g of [20.000001, 21, 30, 2000]) expect(letter(to, g)).toEqual(unknown)
  }
  for (const to of ['TW', 'VG', 'VI', 'XK', 'ZZ']) expect(letter(to, 20)).toEqual(unknown)
})

it('UG separates the published start, observation and internal Kampala review cutoff', () => {
  const at = (iso: string) => liveQuote('UG', 'CN', 'letter', 20, undefined, new Date(iso))
  expect(quote('UG', 'CN', 'letter', 20, '2022-10-14').rows).toEqual([])
  expect(quote('UG', 'CN', 'letter', 20, '2022-10-15').timing).toMatchObject({
    kind: 'historical',
    basis: 'published',
    effectiveFrom: '2022-10-15',
    effectiveThrough: undefined,
  })
  expect(at('2026-12-13T05:21:17.388Z').rows).toEqual([])
  expect(at('2026-12-13T05:21:17.389Z').rows).toHaveLength(1)
  expect(quote('UG', 'CN', 'letter', 20, '2026-12-14').rows).toEqual([])
  expect(at('2026-12-31T20:59:59.999Z').rows).toHaveLength(1)
  expect(at('2026-12-31T21:00:00Z')).toMatchObject({
    ...unknown,
    timing: { reason: 'recheck-required' },
  })
})
