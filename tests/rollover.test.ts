import { expect, it, vi } from 'vitest'
import { bands, quote, tariffFor } from '../packages/calculator'
import { selectRevision } from '../packages/calculator/tariffWindow'

// Test-only invented prices. Override the whole edition file in this suite,
// never add synthetic rows to the operator ledger.
vi.mock('../packages/postal-data/revisions.json', () => {
  const source = 'https://example.org/announced'
  const sample = { service: 'plain', grams: 10, minor: 999, reference: source }
  const rule = {
    name: 'test',
    service: 'plain',
    method: 'box',
    bands: [
      [10, 999],
      [80, 1099],
    ],
  }
  const checked = '2026-12-14'
  const v = {
    book: {
      code: 'FR',
      currency: 'EUR',
      zone: 'Europe/Paris',
      operator: 'La Poste',
      checked,
      domestic: source,
      international: source,
      rules: [
        { ...rule, to: 'domestic' },
        { ...rule, to: 'CN' },
      ],
    },
    fixture: {
      currency: 'EUR',
      domestic: { ...sample, to: 'FR' },
      international: { ...sample, to: 'CN' },
    },
    review: {
      date: checked,
      digest: 'a'.repeat(64),
      recheck: '2027-01-05',
      period: {
        observedAt: '2026-12-14T03:00:00Z',
        source,
        locator: 'test table',
        effectiveFrom: '2027-01-01',
      },
    },
  }
  return { default: { FR: [v], NL: [{}] } }
})

const before = new Date('2026-12-31T22:59:59.999Z')
const after = new Date(+before + 1)
it('switches source, fixtures, amounts and weight tiers in the same local millisecond', () => {
  const fr = (at: Date, day?: string) => quote('FR', 'CN', 'letter', 20, day, at)
  expect(fr(before).rows.map((r) => r.price)).toEqual([225, 505])
  expect(bands('FR', 'CN', undefined, before)).toContain(20)
  expect(fr(before, '2027-01-01').timing?.kind).toBe('scheduled')
  expect(fr(before, '2027-01-01').rows).toEqual(fr(after).rows)
  expect(fr(after)).toMatchObject({
    rows: [{ price: 1099, limit: 80, source: 'https://example.org/announced' }],
    timing: { kind: 'current', postingDay: '2027-01-01', checked: '2026-12-14' },
  })
  expect(tariffFor('FR', undefined, after).edition.fixture?.international.minor).toBe(999)
  expect(bands('FR', 'CN', undefined, after)).toEqual([10, 80])
  expect(bands('FR', 'CN', '2027-01-01', before)).toEqual([10, 80])
  expect(
    bands('FR', 'CN', undefined, after).map(
      (g) => quote('FR', 'CN', 'letter', g, undefined, after).rows[0].price,
    ),
  ).toEqual([999, 1099])
  expect(fr(after, '2026-12-31').timing?.kind).toBe('historical')
  expect(fr(after, '2026-12-31').rows).toEqual(fr(before).rows)
  expect(quote('FR', 'CN', 'card', 0, undefined, after).rows).toEqual([])
  expect(quote('FR', 'US', 'letter', 20, undefined, after).rows).toEqual([])
  expect(bands('FR', 'US', undefined, after)).toEqual([])
  expect(fr(new Date('2027-01-05T23:00:00Z')).timing).toMatchObject({ reason: 'recheck-required' })
  expect(fr(after, '2027-02-29').rows).toEqual([])
  expect(fr(new Date(NaN)).rows).toEqual([])
  expect(quote('NL', 'US', 'letter', 20, undefined, before).timing).toMatchObject({
    reason: 'invalid-revisions',
  })
})

const base = {
  book: { code: 'CA', currency: 'CAD', zone: 'America/Toronto', checked: '2026-12-14' },
  review: { date: '2026-12-14', recheck: '2027-02-28' },
}
const edition = (start: string, end?: string) => ({
  book: { ...base.book },
  review: {
    ...base.review,
    period: {
      observedAt: '2026-12-14T03:00:00Z',
      source: 'https://example.org/',
      locator: 'test table',
      effectiveFrom: start,
      effectiveThrough: end,
    },
  },
})
const january = edition('2027-01-01', '2027-01-10')
const february = edition('2027-02-01')
const now = new Date('2027-02-02T18:00:00Z')
it('reserves a whole day for its announced owner before eligibility, even with a live legacy book', () => {
  const choose = (day: string) => selectRevision(base, [january, february], now, day)
  expect(choose('2026-12-31').edition).toBe(base)
  expect(choose('2027-01-01').edition).toBe(january)
  expect(choose('2027-01-10').timing.kind).toBe('historical')
  expect(choose('2027-01-11').timing).toMatchObject({ reason: 'official-end' })
  expect(choose('2027-01-31').edition).toBe(january)
  expect(choose('2027-02-01').edition).toBe(february)
  const stale = { ...january, review: { ...january.review, recheck: '2027-01-03' } }
  expect(selectRevision(base, [stale], now, '2027-01-04').timing).toMatchObject({
    reason: 'recheck-required',
  })
  const missing = { ...january, book: { ...january.book, validFrom: '2027-01-03' } }
  expect(selectRevision(base, [missing], now, '2027-01-02').timing).toMatchObject({
    reason: 'before-supported-range',
  })
  expect(
    selectRevision(base, [january], new Date('2026-12-13T05:00:00Z'), '2027-01-01').timing,
  ).toMatchObject({ reason: 'review-in-future' })
})
it('rejects overlaps, duplicates, unsorted or conflicting identities and invalid dates', () => {
  for (const chain of [
    [january, edition('2027-01-10')],
    [february, february],
    [february, january],
    [edition('2027-02-29')],
    [base],
    ...[{ code: 'FR' }, { currency: 'USD' }, { zone: 'America/Vancouver' }].map((change) => [
      { ...january, book: { ...base.book, ...change } },
    ]),
  ])
    expect(selectRevision(base, chain, now).timing.kind).toBe('unavailable')
  expect(selectRevision(january, [edition('2027-01-10')], now).timing).toMatchObject({
    reason: 'conflicting-revisions',
  })
})
