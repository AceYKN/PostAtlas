import { describe, expect, it } from 'vitest'
import { bands, quote as liveQuote, operators } from '../packages/calculator'
import { majorAmount } from '../packages/calculator/money'
import { rateBook } from '../packages/schema'
import areas from '../packages/postal-data/areas.json'
import evidence from '../docs/tariff-evidence/nigeria-2026-12-13.json'
import { fixtureQuote } from './fixtureClock'

const day = '2026-12-13'
const letter = (to: string, g: number) => fixtureQuote('NG', to, 'letter', g, day)
const unknown = { rows: [], error: 'unpriced' }
const foreign = evidence.international

it('NG quotes counter delivery, not home delivery or the conflicting second band', () => {
  expect(bands('NG', 'NG')).toEqual([20])
  for (let g = 1; g <= 20; g++)
    expect(letter('NG', g).rows).toMatchObject([
      {
        original: 'Counter Delivery',
        service: 'plain',
        price: 30000,
        extra: 0,
        limit: 20,
        source: evidence.domestic.tariff,
        extraSource: evidence.domestic.calculator,
        method: 'branch',
      },
    ])
  for (const g of [0.5, 1.1, 19.999, 20.001, 21, 35, 40]) expect(letter('NG', g)).toEqual(unknown)
  for (const g of [0, -1, NaN, Infinity]) expect(letter('NG', g).error).toBe('invalid')
})

describe('NIPOST international documents', () => {
  for (const entry of foreign.observations)
    it(
      entry.to + ' matches displayed totals and independent PDF columns, including registration',
      () => {
        const {
          to,
          ordinaryFirstNGN,
          registeredFirstNGN,
          eachAdditional20gNGN,
          ordinaryTotalsNGN,
          registeredTotalsNGN,
        } = entry
        expect(bands('NG', to)).toEqual([20, 40])
        for (const [idx, g] of foreign.weightsGrams.entries()) {
          // The official 41 g result checks the second step, not our supported maximum.
          const units = [0, 1, 1, 2][idx]
          for (const [i, first] of [ordinaryFirstNGN, registeredFirstNGN].entries()) {
            const expected = (i ? registeredTotalsNGN : ordinaryTotalsNGN)[idx]
            expect(expected * 100).toBe(((first + units * eachAdditional20gNGN) * 10750) / 100)
            if (g > 40) expect(letter(to, g)).toEqual(unknown)
          }
        }
        for (let g = 20; g <= 40; g++) {
          const rows = letter(to, g).rows
          expect(rows).toHaveLength(2)
          for (const [i, row] of rows.entries()) {
            const base =
              (i ? registeredFirstNGN : ordinaryFirstNGN) + (g > 20 ? eachAdditional20gNGN : 0)
            const expected = (i ? registeredTotalsNGN : ordinaryTotalsNGN)[
              g === 20 ? 0 : g === 40 ? 2 : 1
            ]
            expect(row).toMatchObject({
              service: i ? 'registered' : 'plain',
              price: expected * 100,
              extra: (base * 75) / 10,
              limit: g === 20 ? 20 : 40,
              proof: i ? 'depends' : 'none',
              method: 'branch',
              source: i
                ? foreign.registeredTable + '#page=' + entry.registeredPage
                : foreign.ordinaryTable + '#page=' + entry.ordinaryPage,
              extraSource: foreign.calculator,
            })
            expect(row.price - row.extra).toBe(base * 100)
            expect(majorAmount(row.price, 'NGN')).toBe(expected)
          }
        }
        for (const g of [0.1, 1, 19, 19.999, 20.001, 20.5, 39.99, 40.001, 41, 2000])
          expect(letter(to, g)).toEqual(unknown)
      },
    )
})

it('NG has eight named foreign directions and no inferred cards, postbox or suspensions', () => {
  const verified = ['AL', 'AU', 'BR', 'BS', 'CA', 'CN', 'GH', 'QA']
  expect(foreign.observations.map((v) => v.to)).toEqual(verified)
  for (const to of Object.keys(areas)) {
    expect(fixtureQuote('NG', to, 'card', 0, day)).toEqual(unknown)
    if (to === 'NG' || verified.includes(to)) continue
    expect(bands('NG', to)).toEqual([])
    expect(letter(to, 20)).toEqual(unknown)
  }
  expect(fixtureQuote('CZ', 'CU', 'letter', 20, day).error).toBe('suspended')
  expect(fixtureQuote('TW', 'NG', 'letter', 20, day).error).toBe('unpriced')
})

it('NG does not treat observation or recheck as a published effective date', () => {
  const q = (iso: string, requested?: string) =>
    liveQuote('NG', 'AL', 'letter', 20, requested, new Date(iso))
  expect(q('2026-12-13T10:00:00Z').timing).toMatchObject({
    kind: 'current',
    basis: 'observed',
    effectiveFrom: undefined,
    effectiveThrough: undefined,
  })
  expect(q('2026-12-13T10:00:00Z', '2026-12-12')).toMatchObject(unknown)
  expect(q('2026-12-13T10:00:00Z', '2026-12-14')).toMatchObject(unknown)
  expect(q('2026-12-31T22:59:59Z').rows).toHaveLength(2)
  expect(q('2026-12-31T23:00:00Z')).toMatchObject({ ...unknown, timing: { reason: 'recheck-required' } })
})

it('rejects unverified fee stacking or fractional kobo tax instead of silently rounding', () => {
  const book = operators.NG
  const taxed = book.rules.find((r) => r.vatBps)!
  for (const change of [
    { vatBps: 0 },
    { extra: 10000 },
    { extraSource: undefined },
    { bands: [[20, 12345]] },
    { card: 5000 },
    { step: [20, 40000, 40] },
  ]) {
    expect(
      rateBook.safeParse({ ...book, rules: [book.rules[0], { ...taxed, ...change }] }).success,
    ).toBe(false)
  }
})
