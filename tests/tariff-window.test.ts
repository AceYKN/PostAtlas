import { expect, it } from 'vitest'
import {
  tariffWindow,
  type TariffBookDates,
  type TariffReviewDates,
} from '../packages/calculator/tariffWindow'

const checked = '2026-12-13'
const utc = new Date('2026-12-12T18:29:25.864Z')
const book: TariffBookDates = { code: 'CA', zone: 'America/Toronto', checked }
const review: TariffReviewDates = { date: checked, recheck: '2027-01-12' }
const evidence = {
  observedAt: utc.toISOString(),
  source: 'https://example.org/price.pdf#page=2',
  locator: 'Table 2',
}
const later = new Date('2027-03-01T00:00:00Z')
const lastDay = new Date('2027-01-12T15:00:00Z')

it('admits the verified legacy snapshot on each local day without backdating history', () => {
  expect(tariffWindow(book, review, utc)).toMatchObject({
    kind: 'current',
    postingDay: '2026-12-12',
    basis: 'observed',
  })
  expect(tariffWindow({ code: 'JP', checked }, review, utc)).toMatchObject({
    kind: 'current',
    postingDay: '2026-12-13',
  })
  expect(tariffWindow(book, review, utc, '2026-12-11')).toMatchObject({ reason: 'before-observation' })
  expect(tariffWindow(book, review, later, '2000-01-01')).toMatchObject({ reason: 'before-observation' })
  expect(tariffWindow(book, review, later, '2026-12-12')).toMatchObject({ reason: 'before-observation' })
  expect(tariffWindow(book, review, later, '2026-12-13')).toMatchObject({
    kind: 'historical',
    basis: 'observed',
  })
  expect(tariffWindow(book, { ...review, period: evidence }, later, '2026-12-12')).toMatchObject({
    kind: 'historical',
    basis: 'observed',
  })
})
it('checks local midnight, including the last reviewed day and the following instant', () => {
  const caEnd = Date.parse('2027-01-13T05:00:00Z')
  expect(tariffWindow(book, review, new Date(caEnd - 1)).kind).toBe('current')
  expect(tariffWindow(book, review, new Date(caEnd))).toMatchObject({ reason: 'recheck-required' })
  expect(tariffWindow(book, review, lastDay).kind).toBe('current')
  expect(tariffWindow({ code: 'JP', checked }, review, lastDay)).toMatchObject({
    reason: 'recheck-required',
  })
  expect(tariffWindow(book, review, later)).toMatchObject({ reason: 'recheck-required' })
  expect(tariffWindow(book, review, later, '2027-01-12').kind).toBe('historical')
  expect(tariffWindow(book, review, later, '2027-01-13')).toMatchObject({ reason: 'recheck-required' })
})
it('never promotes legacy support dates into an official term or a future announcement', () => {
  const clipped = { ...book, validFrom: '2026-12-10', expiry: '2026-12-31' }
  expect(tariffWindow(clipped, review, utc)).toMatchObject({
    kind: 'current',
    basis: 'observed',
    effectiveFrom: undefined,
    effectiveThrough: undefined,
  })
  expect(tariffWindow(clipped, review, later, '2026-12-09')).toMatchObject({
    reason: 'before-supported-range',
  })
  expect(tariffWindow(clipped, review, later, '2026-12-11')).toMatchObject({
    reason: 'before-observation',
  })
  expect(tariffWindow(clipped, review, utc, '2026-12-31')).toMatchObject({
    reason: 'no-announced-period',
  })
  expect(tariffWindow(clipped, review, later, '2026-12-31').kind).toBe('historical')
  expect(tariffWindow(clipped, review, later, '2027-01-01')).toMatchObject({
    reason: 'after-supported-range',
  })
})
it('keeps historical and announced versions separate from currently applicable prices', () => {
  const past = {
    ...review,
    period: { ...evidence, effectiveFrom: '2026-05-01', effectiveThrough: '2026-12-31' },
  }
  expect(tariffWindow(book, past, later, '2026-04-30')).toMatchObject({ reason: 'not-yet-effective' })
  for (const d of ['2026-05-01', '2026-12-31'])
    expect(tariffWindow(book, past, later, d)).toMatchObject({ kind: 'historical', basis: 'published' })
  expect(tariffWindow(book, past, later, '2027-01-01')).toMatchObject({ reason: 'official-end' })
  const next = { ...review, period: { ...evidence, effectiveFrom: '2027-01-01' } }
  expect(tariffWindow(book, next, utc)).toMatchObject({ reason: 'not-yet-effective' })
  expect(tariffWindow(book, next, utc, '2027-01-01')).toMatchObject({
    kind: 'scheduled',
    basis: 'published',
  })
  expect(tariffWindow(book, next, lastDay).kind).toBe('current')
  expect(tariffWindow(book, next, utc, '2027-01-13')).toMatchObject({ reason: 'recheck-required' })
})
it('rejects missing, malformed, inconsistent or future-dated evidence', () => {
  expect(tariffWindow(book, undefined, utc).kind).toBe('unavailable')
  for (const recheck of ['2027-02-29', '2027-13-01', '2027-12-31junk', '2026-12-11'])
    expect(tariffWindow(book, { ...review, recheck }, utc).kind).toBe('unavailable')
  for (const observedAt of [
    '2026-12-13',
    '2026-12-12T16:00:00+00:00',
    '2026-12-12T24:00:00Z',
    '2026-12-12T06:00:00Z',
    '2026-12-12T18:30:00Z',
  ])
    expect(tariffWindow(book, { ...review, period: { ...evidence, observedAt } }, utc).kind).toBe(
      'unavailable',
    )
  for (const period of [
    { ...evidence, source: 'file://local' },
    { ...evidence, locator: '   ' },
    { ...evidence, effectiveFrom: '2026-12-31', effectiveThrough: '2026-12-13' },
  ])
    expect(tariffWindow(book, { ...review, period }, utc).kind).toBe('unavailable')
  expect(tariffWindow(book, review, utc, '2026-02-29')).toMatchObject({ reason: 'invalid-posting-date' })
  expect(tariffWindow({ ...book, zone: 'Not/A_Zone' }, review, utc)).toMatchObject({
    reason: 'invalid-zone',
  })
  expect(tariffWindow(book, review, new Date('2026-12-12T12:00:00Z'))).toMatchObject({
    reason: 'review-in-future',
  })
  expect(tariffWindow({ ...book, checked: '2026-12-12' }, review, utc)).toMatchObject({
    reason: 'invalid-review',
  })
})

it('compares the recheck day with the observation at the origin, not the Taipei ledger label', () => {
  const local = { ...review, recheck: '2026-12-12', period: evidence }
  expect(tariffWindow(book, local, utc).kind).toBe('current')
  expect(tariffWindow(book, local, new Date('2026-12-13T05:00:00Z'))).toMatchObject({
    reason: 'recheck-required',
  })
  expect(tariffWindow({ code: 'JP', checked }, local, utc)).toMatchObject({ reason: 'invalid-review' })
})
