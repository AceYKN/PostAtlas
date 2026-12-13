import { expect, it } from 'vitest'
import { bands, quote as liveQuote, units } from '../packages/calculator'
import { majorAmount, tariffAmount } from '../packages/calculator/money'
import areas from '../packages/postal-data/areas.json'
import audit from '../packages/postal-data/audit.json'
import evidence from '../docs/tariff-evidence/benin-2026-12-13.json'
import { fixtureQuote, snapshotClock } from './fixtureClock'

const day = '2026-12-13'
const letter = (to: string, g: number) => fixtureQuote('BJ', to, 'letter', g, day)
const unknown = { rows: [], error: 'unpriced' }
const neighbours = ['BF', 'NE', 'NG', 'TG']
const observed = evidence.tariff
const documentTable = evidence.source.documentGrid.url + '#page=5'

it('BJ first 20 g: keep the two official document minima and add basic registration once', () => {
  expect(observed.throughGrams).toBe(20)
  expect(observed.domestic).toMatchObject({ ordinaryXOF: 350, registrationXOF: 1000 })
  expect(observed.frontaliers).toMatchObject({ ordinaryXOF: 450, registrationXOF: 1500 })
  for (const to of ['BJ', ...neighbours]) {
    const { ordinaryXOF, registrationXOF, registeredTotalXOF } =
      to === 'BJ' ? observed.domestic : observed.frontaliers
    expect(registeredTotalXOF).toEqual(ordinaryXOF + registrationXOF)
    expect(bands('BJ', to, day, snapshotClock)).toEqual([20])
    for (const g of [0.1, 1, 10, 10.001, 19.999, 20, 0.02 * units.kg]) {
      const rows = letter(to, g).rows
      expect(rows).toMatchObject([
        {
          service: 'plain',
          original: 'Envoi ordinaire',
          price: ordinaryXOF * 100,
          extra: 0,
          source: documentTable,
          method: 'branch',
          proof: 'none',
          limit: 20,
        },
        {
          service: 'registered',
          original: 'Envoi recommandé',
          price: registeredTotalXOF * 100,
          extra: registrationXOF * 100,
          source: documentTable,
          extraSource: evidence.source.product.url,
          method: 'branch',
          proof: 'depends',
          limit: 20,
        },
      ])
      expect(majorAmount(rows[1].price, 'XOF')).toBe(to === 'BJ' ? 1350 : 1950)
    }
    for (const g of [20.000001, 20.1, 21, 50, 500, 2000, 2001]) {
      expect(letter(to, g)).toMatchObject(unknown)
    }
    for (const g of [0, -1, NaN, Infinity]) expect(letter(to, g).error).toBe('invalid')
  }
  expect(tariffAmount(letter('TG', 20).rows[1].price, 'XOF', 'en-US')).toMatch(/1,950$/)
})

it('BJ does not convert unverified regional labels into prices or treat letters as cards', () => {
  expect(Object.keys(observed.frontaliers.codes).sort()).toEqual(neighbours)
  const priced = []
  for (const to of Object.keys(areas)) {
    expect(fixtureQuote('BJ', to, 'card', 0, day)).toMatchObject(unknown)
    const result = letter(to, 20)
    if (result.rows.length) priced.push(to)
    else expect(result).toMatchObject(unknown)
  }
  expect(priced.sort()).toEqual(['BJ', ...neighbours].sort())
  for (const to of ['GH', 'CI', 'ML', 'FR', 'CN', 'US']) {
    expect(bands('BJ', to, day, snapshotClock)).toEqual([])
    expect(letter(to, 20)).toMatchObject(unknown)
  }
})

it('BJ observes in Porto-Novo time without inventing publication or future eligibility', () => {
  expect(audit.origins.BJ.period).toEqual(evidence.period)
  const now = (n: number | string) => liveQuote('BJ', 'NE', 'letter', 20, undefined, new Date(n))
  const at = Date.parse(evidence.period.observedAt)
  expect(now(at - 1)).toMatchObject(unknown)
  expect(now(at).timing).toMatchObject({ basis: 'observed', kind: 'current', postingDay: day })
  expect(fixtureQuote('BJ', 'NE', 'letter', 20, '2026-12-12')).toMatchObject(unknown)
  expect(fixtureQuote('BJ', 'NE', 'letter', 20, '2026-12-14')).toMatchObject(unknown)
  expect(now('2026-12-31T22:59:59Z').rows).toHaveLength(2)
  expect(now('2026-12-31T23:00:00Z')).toMatchObject(unknown)
})
