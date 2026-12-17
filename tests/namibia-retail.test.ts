import { expect, it } from 'vitest'
import { bands, quote } from '../packages/calculator'
import { majorAmount, tariffAmount } from '../packages/calculator/money'
import evidence from '../docs/tariff-evidence/namibia-2026-12-17.json'
import areas from '../packages/postal-data/areas.json'

const clock = new Date('2026-12-17T10:00:00Z')
const letter = (to: string, g: number, date?: string, at = clock) =>
  quote('NA', to, 'letter', g, date, at)
const card = (to: string) => quote('NA', to, 'card', 0, undefined, clock)
const unknown = { rows: [], error: 'unpriced' }

it('keeps Namibian postage distinct from US dollars in every interface language', () => {
  for (const locale of ['zh-CN', 'zh-TW', 'en', 'ja', 'de']) {
    expect(tariffAmount(1350, 'NAD', locale)).toContain('NAD')
    expect(tariffAmount(1350, 'USD', locale)).not.toContain('NAD')
  }
})

it('NA domestic standard letter uses a sender-supplied DL maxi envelope, not a prepaid envelope', () => {
  for (const grams of [0.01, 20, 49.99, 50]) {
    const { rows } = letter('NA', grams)
    expect(rows).toMatchObject([
      {
        service: 'plain',
        method: 'branch',
        proof: 'none',
        price: 800,
        extra: 0,
        limit: 50,
        format: 'DL maxi · ≤ 235 × 120 mm',
        source: evidence.sources.tariff,
      },
    ])
    expect(majorAmount(rows[0].price, 'NAD')).toBe(8)
  }
  expect(letter('NA', 50.000001)).toEqual(unknown)
  expect(letter('NA', 0).error).toBe('invalid')
  expect(card('NA')).toEqual(unknown)
  expect(quote('NA', 'NA', 'printed', 250, undefined, clock)).toEqual(unknown)
})

it('NA separates SADC, the rest of Africa and Europe, and other destinations for letters and cards', () => {
  const members = 'AO BW KM CD SZ LS MG MW MU MZ NA SC ZA TZ ZM ZW'.split(' ')
  const zoneA = members.filter((to) => to !== 'MG' && to !== 'NA')
  expect(evidence.zones.A.split(' ').sort()).toEqual(zoneA.sort())
  const destinations = new Set<string>()
  for (const [zone, toList] of Object.entries(evidence.zones)) {
    const [postage, postcard] = zone === 'A' ? [1350, 1510] : zone === 'B' ? [1670, 1640] : [1940, 1640]
    for (const to of toList.split(' ')) {
      expect(destinations.has(to)).toBe(false)
      destinations.add(to)
      expect(Object.hasOwn(areas, to)).toBe(true)
      expect(bands('NA', to, undefined, clock)).toEqual([10])
      for (const g of [0.01, 5, 9.999999, 10]) {
        expect(letter(to, g).rows).toMatchObject([
          {
            service: 'air',
            method: 'branch',
            proof: 'none',
            price: postage,
            extra: 0,
            limit: 10,
            original: 'Airmail · Zone ' + zone,
            source: evidence.sources.tariff,
          },
        ])
      }
      for (const g of [10.000001, 15, 20, 100]) expect(letter(to, g)).toEqual(unknown)
      expect(card(to).rows).toMatchObject([
        { service: 'air', price: postcard, limit: null, extra: 0, source: evidence.sources.tariff },
      ])
      expect(quote('NA', to, 'card', 51, undefined, clock)).toEqual(card(to))
    }
  }
  for (const to of ['ZA', 'CD', 'KM']) expect(letter(to, 10).rows[0].price).toBe(1350)
  for (const to of ['MG', 'CG', 'KE', 'DE']) expect(letter(to, 10).rows[0].price).toBe(1670)
  for (const to of ['CN', 'JP', 'US', 'AU', 'BR']) expect(letter(to, 10).rows[0].price).toBe(1940)
  for (const to of [...Object.keys(areas), 'ZZ']) {
    if (to === 'NA' || destinations.has(to)) continue
    expect(letter(to, 10)).toEqual(unknown)
    expect(card(to)).toEqual(unknown)
  }
})

it('NA keeps Windhoek local review cutoff distinct from the operator tariff period', () => {
  const live = (iso: string) => letter('ZA', 10, undefined, new Date(iso))
  expect(live('2026-12-17T02:09:58.561Z').timing).toMatchObject({ reason: 'review-in-future' })
  expect(live('2026-12-17T02:09:58.562Z').timing).toMatchObject({ kind: 'current' })
  expect(letter('ZA', 10, '2026-09-30').rows).toEqual([])
  expect(letter('ZA', 10, '2026-10-01').timing).toMatchObject({
    kind: 'historical',
    basis: 'published',
    effectiveFrom: '2026-10-01',
    effectiveThrough: '2027-09-30',
  })
  expect(letter('ZA', 10, '2027-01-01').timing).toMatchObject({ kind: 'scheduled' })
  expect(live('2027-01-16T21:59:59.999Z').rows).toHaveLength(1)
  expect(live('2027-01-16T22:00:00Z')).toMatchObject({
    ...unknown,
    timing: { reason: 'recheck-required' },
  })
  expect(live('2027-09-30T22:00:00Z')).toMatchObject({ ...unknown, timing: { reason: 'official-end' } })
})
