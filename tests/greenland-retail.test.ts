import { createHash } from 'node:crypto'
import { expect, it } from 'vitest'
import { bands, quote } from '../packages/calculator'
import audit from '../packages/postal-data/audit.json'
import revisions from '../packages/postal-data/revisions.json'
import tariffs from '../packages/postal-data/tariffs.json'
import samples from '../packages/postal-data/samples.json'

const before = new Date('2027-01-01T01:59:59.999Z')
const after = new Date(+before + 1) // January 1 midnight in Nuuk, not in Copenhagen.
const limits = [20, 100, 250, 500, 1000, 2000]
const q = (to: string, g: number, at: Date) => quote('GL', to, 'letter', g, undefined, at)

it('binds both editions and independently replays both sides of the Nuuk cutover', () => {
  const base = { book: tariffs.GL, fixture: samples.GL, review: audit.origins.GL }
  for (const [{ book, fixture, review }, now] of [
    [base, before],
    [revisions.GL[0], after],
  ] as const) {
    expect(
      createHash('sha256')
        .update(JSON.stringify([book, fixture, review.date, review.recheck, review.period]))
        .digest('hex'),
    ).toBe(review.digest)
    for (const side of [fixture.domestic, fixture.international]) {
      const result = q(side.to, side.grams, now)
      expect(result.timing?.kind).toBe('current')
      expect(result.rows.find((r) => r.service === side.service)?.price).toBe(side.minor)
    }
  }
  expect(q('DK', 20, before).rows[0].price).toBe(2800)
  expect(q('DK', 20, after).rows[0].price).toBe(3100)
  const pastCutoff = q('DK', 20, new Date('2027-01-28T02:00:00Z'))
  expect(pastCutoff.rows).toEqual([])
  expect(pastCutoff.timing).toMatchObject({ reason: 'recheck-required' })
})

it('uses the operator’s six inclusive gross-DKK bands; the successor restricts international documents to P/G', () => {
  const cases = [
    [before, 'GL', [19, 20, 34, 51, 85, 91], [25, 38, 57, 104, 170, 224]],
    [before, 'DK', [28, 44, 75, 135, 191, 279], []],
    [before, 'CN', [37, 79, 164, 266, 331, 453], []],
    [before, 'US', [37, 79, 164, 266, 331, 453], []],
    [after, 'GL', [21, 22, 38, 56, 93, 100], [28, 42, 63, 115, 187, 245]],
    [after, 'DK', [31, 48, 82, 148, 210], []],
    [after, 'CN', [41, 87, 180, 292, 364], []],
    [after, 'US', [41, 87, 180, 292, 364], []],
  ] as const
  for (const [now, to, first, second] of cases) {
    const stops = limits.slice(0, first.length)
    expect(bands('GL', to, undefined, now)).toEqual(stops)
    for (const [i, cap] of stops.entries()) {
      for (const g of [(stops[i - 1] ?? 0) + 0.001, cap]) {
        const rows = q(to, g, now).rows
        expect(rows.map((row) => row.price)).toEqual(
          second.length ? [first[i] * 100, second[i]! * 100] : [first[i] * 100],
        )
        expect(
          rows.every(
            (r) => r.extra === 0 && r.method === 'branch' && r.proof === 'none' && r.limit === cap,
          ),
        ).toBe(true)
        if (now === after && to !== 'GL') expect(rows[0].format).toContain('381 × 305 × 30 mm')
      }
    }
    const over = q(to, stops.at(-1)! + 0.001, now)
    expect(over.rows).toEqual([])
    expect(over.error).toBe(now === after && to !== 'GL' ? 'unpriced' : 'outside')
  }
})

it('does not invent postcards, printed paper, special services or other destination mappings', () => {
  for (const now of [before, after]) {
    for (const to of ['GL', 'DK', 'CN', 'US']) {
      for (const kind of ['card', 'printed'] as const) {
        expect(quote('GL', to, kind, 20, undefined, now).rows).toEqual([])
      }
    }
    for (const to of ['GB', 'DE', 'FO', 'HK', 'CA']) expect(q(to, 20, now).error).toBe('unpriced')
  }
})
