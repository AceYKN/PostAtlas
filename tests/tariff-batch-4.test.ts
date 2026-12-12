import { expect, it } from 'vitest'
import { fixtureQuote as quote } from './fixtureClock'
import { priceLabel } from '../packages/calculator'
import { exchange } from '../packages/calculator/fx'
const today = '2026-12-13'
const cost = (from: string, to: string, g: number, day = today, card = false) =>
  quote(from, to, card ? 'card' : 'letter', g, day).rows.map((r) => r.price)
it('DO operator classes and confirmed boundaries', () => {
  expect(
    quote('DO', 'DO', 'letter', 50, today).rows.map((r) => [r.service, r.price, r.original]),
  ).toEqual([
    ['localLetterReg', 2500, 'Correo Certificado · Ciudad'],
    ['otherLetterReg', 3500, 'Correo Certificado · Interior'],
  ])
  expect(cost('DO', 'DO', 50.001)).toEqual([])
  for (const [to, price] of Object.entries({ US: 16000, ES: 17500, CN: 20000 })) {
    expect(cost('DO', to, 20)).toEqual([price, price + 10000])
    expect(cost('DO', to, 20.001)).toEqual([])
    expect(cost('DO', to, 50)).toEqual([])
    expect(cost('DO', to, 1, today, true)).toEqual([])
  }
})
it('BD gazette domestic thresholds and exclusions', () => {
  expect(cost('BD', 'BD', 200)).toEqual([1000, 1500])
  expect(cost('BD', 'BD', 200.001)).toEqual([2000, 2500])
  expect(cost('BD', 'BD', 2000)).toEqual([2000, 2500])
  expect(cost('BD', 'BD', 0, today, true)).toEqual([1000])
  expect(cost('BD', 'CN', 100, '2026-08-31')).toEqual([])
  expect(cost('BD', 'CN', 100, '2026-09-01')).toEqual([24950, 34950])
  for (const to of ['IT', 'KP', 'TN']) expect(cost('BD', to, 20)).toEqual([])
})
it('BD first 100g + one-off Tk 2, charges per further started 100g, one-off registration Tk 100', () => {
  for (const [to, [base, inc]] of Object.entries({
    IN: [203.5, 82.5],
    AF: [214.5, 93.5],
    CN: [247.5, 66],
    GI: [247.5, 66],
    AU: [302.5, 165],
    AL: [333.5, 192.5],
    AT: [335.5, 192.5],
    US: [396, 247.5],
  })) {
    for (const [g, n] of [
      [1, 0],
      [100, 0],
      [100.001, 1],
      [200, 1],
      [200.001, 2],
      [2000, 19],
    ]) {
      const expected = (base + inc * n + 2) * 100
      expect(cost('BD', to, g), to + ' ' + g).toEqual([expected, expected + 10000])
    }
    expect(cost('BD', to, 2000.001)).toEqual([])
    expect(cost('BD', to, 10, today, true)).toEqual([])
  }
})
it('BH named destinations only, 0.500 registration, end zone D before disputed bracket', () => {
  expect(cost('BH', 'BH', 20)).toEqual([200, 700])
  expect(cost('BH', 'JO', 40)).toEqual([])
  expect(cost('BH', 'IN', 40)).toEqual([625, 1125])
  expect(cost('BH', 'IN', 40.001)).toEqual([750, 1250])
  expect(cost('BH', 'IN', 2000)).toEqual([12000, 12500])
  for (const to of ['CA', 'JP', 'AU', 'NZ']) {
    expect(cost('BH', to, 500), to).toEqual([4000, 4500])
    expect(cost('BH', to, 500.001), to).toEqual([])
    expect(cost('BH', to, 750), to).toEqual([])
  }
})
it('BH 625 fils three-decimal labels, scale before exchange', () => {
  const date = today
  expect(priceLabel(625, 'BH', 'en-US')).toContain('0.625')
  expect(
    exchange('BHD', 'USD', 625, 'en-US', { BHD: { rate: 1, date }, USD: { rate: 2, date } })?.display,
  ).toContain('1.25')
})
