import { expect, it } from 'vitest'
import audit from '../packages/postal-data/audit.json'
import { operators, quote, referenceTariffs, type Kind } from '../packages/calculator'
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

const snapshotClock = new Date('2026-12-13T10:00:00Z')
it('rejects invalid routes, malformed calendar dates and unsupported periods before returning any price', () => {
  for (const from of ['JP', 'CA', 'FR', 'BD']) {
    for (const day of ['2000-01-01', '2030-01-01', '2026-02-29', '2026-12-32', '2026-12-13Z', '']) {
      expect(quote(from, 'DE', 'letter', 20, day, snapshotClock), from + ' ' + day).toMatchObject({
        rows: [],
        error: 'unpriced',
        timing: { kind: 'unavailable' },
      })
    }
  }
  for (const to of ['ZZ', 'AQ', 'constructor'])
    expect(quote('JP', to, 'letter', 20, undefined, snapshotClock).rows).toEqual([])
  expect(quote('JP', 'DE', 'parcel' as Kind, 20, undefined, snapshotClock).rows).toEqual([])
  expect(quote('JP', 'DE', 'letter', 20, null as unknown as string, snapshotClock).rows).toEqual([])
  expect(referenceTariffs('CN', 'JP', 'parcel' as Kind, 20, undefined, snapshotClock)).toBeUndefined()
  for (const day of ['2026-12-32', '2026-12-13junk', '2026-12-14'])
    expect(referenceTariffs('CN', 'JP', 'letter', 20, day, snapshotClock)).toBeUndefined()
})

it('keeps offline snapshot provenance and never treats an elapsed recheck as a current price', () => {
  const jp = (clock: Date, day?: string) => quote('JP', 'DE', 'letter', 20, day, clock)
  const live = jp(snapshotClock)
  expect(live.timing).toMatchObject({ kind: 'current', postingDay: checked, basis: 'observed', checked })
  expect(live.rows.map((r) => r.price)).toEqual([120, 140, 600])
  expect(jp(snapshotClock, '2026-12-14').rows).toEqual([])
  const close = Date.parse('2027-01-12T15:00:00Z')
  expect(jp(new Date(close - 1)).rows).toEqual(live.rows)
  expect(jp(new Date(close))).toMatchObject({
    rows: [],
    timing: { kind: 'unavailable', reason: 'recheck-required' },
  })
  // Taipei's final hour was already 14 December in Tokyo. Without an exact
  // review instant, do not backdate the observation to the 13th in hindsight.
  expect(jp(later, checked).timing).toMatchObject({ reason: 'before-observation' })
  const archived = jp(later, '2026-12-14')
  expect(archived.timing).toMatchObject({
    kind: 'historical',
    postingDay: '2026-12-14',
    basis: 'observed',
  })
  expect(archived.rows).toEqual(live.rows)
  expect(referenceTariffs('CN', 'JP', 'letter', 20, undefined, later)).toBeUndefined()
  expect(referenceTariffs('CN', 'JP', 'letter', 20, checked, later)).toMatchObject({
    acceptance: 'unverified',
    timing: { kind: 'historical', basis: 'observed' },
  })
})

it('carries past Royal Mail stops only when an incident date supports them', () => {
  const result = (day: string) => quote('GB', 'SO', 'letter', 20, day, snapshotClock)
  expect(result('1991-10-15').error).toBe('unpriced')
  expect(result('1991-11-01').error).toBe('suspended')
  expect(result('1991-11-31').error).toBe('unpriced')
  expect(result('2030-01-01').error).toBe('unpriced')
  expect(quote('US', 'HT', 'letter', 20, '2000-01-01', snapshotClock).error).toBe('unpriced')
  expect(quote('US', 'HT', 'letter', 20, undefined, snapshotClock).error).toBe('suspended')
})

it('only carries published prices within their documented period', () => {
  const fr = (day: string) => quote('FR', 'CN', 'letter', 20, day, snapshotClock)
  expect(fr('2026-01-01').timing).toMatchObject({
    kind: 'historical',
    basis: 'published',
    period: { source: expect.stringMatching(/^https:\/\/www\.laposte\.fr\//) },
  })
  expect(fr('2026-12-31').timing).toMatchObject({ kind: 'scheduled', basis: 'published' })
  expect(fr('2026-12-31').rows.map((r) => r.price)).toEqual([225, 505])
  expect(tariffWindow(operators.FR, audit.origins.FR, snapshotClock, '2027-01-01')).toMatchObject({
    reason: 'official-end',
  })
  const next = fr('2027-01-01')
  if (next.rows.length)
    expect(next.timing).toMatchObject({ kind: 'scheduled', effectiveFrom: '2027-01-01' })
  else expect(next.error).toBe('unpriced')
  const bd = quote('BD', 'CN', 'letter', 100, '2026-09-01', snapshotClock)
  expect(bd.timing).toMatchObject({
    kind: 'historical',
    effectiveFrom: '2026-09-01',
    basis: 'published',
  })
  expect(bd.rows.map((r) => r.price)).toEqual([24950, 34950])
  expect(quote('BD', 'CN', 'letter', 100, '2026-12-14', snapshotClock).rows).toEqual([])
})

it('expires at local midnight on both 23- and 25-hour posting days', () => {
  for (const [date, recheck, cutoff] of [
    ['2026-03-28', '2026-03-29', '2026-03-29T22:00:00Z'],
    ['2026-10-24', '2026-10-25', '2026-10-25T23:00:00Z'],
  ]) {
    const rates = { code: 'FR', zone: 'Europe/Paris', checked: date }
    const at = (instant: number) => tariffWindow(rates, { date, recheck }, new Date(instant))
    expect(at(Date.parse(cutoff) - 1)).toMatchObject({ kind: 'current', postingDay: recheck })
    expect(at(Date.parse(cutoff))).toMatchObject({ kind: 'unavailable', reason: 'recheck-required' })
  }
})

it('applies Czech Post’s Cuba acceptance stop by posting date and direction', () => {
  const cz = (date?: string, now = snapshotClock, kind: Kind = 'letter') =>
    quote('CZ', 'CU', kind, kind === 'card' ? 0 : 20, date, now)
  const stopped = { rows: [], error: 'suspended' }
  // The direct dispatch disruption on 17 June was not yet the acceptance stop.
  for (const day of ['2026-06-17', '2026-06-30', '2026-06-31', '2026-12-14'])
    expect(cz(day).error).toBe('unpriced')
  expect(cz('2026-07-01')).toEqual(stopped)
  expect(cz('2026-07-09')).toEqual(stopped)
  expect(cz()).toEqual(stopped)
  expect(cz(undefined, snapshotClock, 'card')).toEqual(stopped)
  expect(cz(undefined, new Date('2026-12-31T22:59:59.999Z'))).toEqual(stopped)
  // Prague’s local midnight: the review horizon is not a reopening.
  const after = new Date('2026-12-31T23:00:00Z')
  expect(cz(undefined, after)).toMatchObject({ rows: [], error: 'unpriced' })
  expect(cz('2026-12-31', after)).toEqual(stopped)
  expect(cz('2027-01-01', after)).toMatchObject({ rows: [], error: 'unpriced' })
  expect(quote('CZ', 'CU', 'letter', 0, undefined, snapshotClock).error).toBe('invalid')
  expect(quote('CU', 'CZ', 'letter', 20, undefined, snapshotClock).error).toBe('unpriced')
  expect(quote('CZ', 'CA', 'letter', 20, undefined, snapshotClock).rows.map((r) => r.price)).toEqual([
    5400,
  ])
  expect(quote('CZ', 'CZ', 'letter', 20, undefined, snapshotClock).rows.map((r) => r.price)).toEqual([
    3100, 3600,
  ])
})
