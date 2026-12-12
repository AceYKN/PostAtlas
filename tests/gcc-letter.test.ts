import { expect, it } from 'vitest'
import { priceLabel } from '../packages/calculator'
import { fixtureQuote as quote } from './fixtureClock'
const rows = (from: string, to: string, grams: number, card = false) =>
  quote(from, to, card ? 'card' : 'letter', grams, '2026-12-13').rows
const amounts = (from: string, to: string, grams: number) =>
  rows(from, to, grams).map((row) => row.price)

it('QA: only named Standard Letter destinations, registered supplement once', () => {
  for (const to of ['QA', 'CN', 'DE', 'IN', 'JP', 'MY', 'SG', 'US']) {
    for (const grams of [1, 20]) {
      expect(amounts('QA', to, grams)).toEqual([1500, 2500])
      expect(rows('QA', to, grams).map((r) => r.extra)).toEqual([0, 1000])
    }
    expect(amounts('QA', to, 20.001)).toEqual([])
    expect(rows('QA', to, 1, true)).toEqual([])
  }
  expect(amounts('QA', 'AU', 20)).toEqual([])
})

it('OM: ordinary and registered are full OMR totals, not a domestic add-on', () => {
  for (const [to, prices] of Object.entries({
    OM: [350, 1050],
    IN: [1800, 3400],
    CN: [2200, 4000],
    SG: [2200, 4000],
  })) {
    for (const grams of [1, 20]) {
      expect(amounts('OM', to, grams)).toEqual(prices)
      expect(rows('OM', to, grams).map((r) => r.extra)).toEqual([0, 0])
    }
    expect(amounts('OM', to, 20.001)).toEqual([])
    expect(rows('OM', to, 1, true)).toEqual([])
  }
  expect(priceLabel(350, 'OM', 'en-US')).toContain('0.350')
  expect(amounts('OM', 'JP', 20)).toEqual([])
})

it('SA: eleven SPL brackets, domestic registered surcharge only', () => {
  let lower = 0
  for (const [end, price] of [
    [20, 900],
    [35, 900],
    [75, 1400],
    [175, 1800],
    [250, 1800],
    [375, 2300],
    [500, 2300],
    [750, 3300],
    [1000, 3300],
    [1500, 3300],
    [2000, 3300],
  ]) {
    for (const grams of [lower + 0.001, end]) {
      expect(amounts('SA', 'SA', grams)).toEqual([price, price + 600])
    }
    lower = end
  }
  expect(amounts('SA', 'SA', 2000.001)).toEqual([])
  for (const [to, prices] of Object.entries({
    SG: [3900, 4800],
    MY: [3900, 4800],
    US: [3900, 4800],
    IN: [3900, 4800],
    JP: [4100, 5000],
  })) {
    for (const grams of [1, 10, 20]) {
      expect(amounts('SA', to, grams)).toEqual(prices)
      expect(rows('SA', to, grams).map((r) => r.extra)).toEqual([0, 0])
    }
    expect(amounts('SA', to, 20.001)).toEqual([])
    expect(rows('SA', to, 1, true)).toEqual([])
  }
  expect(amounts('SA', 'CN', 20)).toEqual([])
})
