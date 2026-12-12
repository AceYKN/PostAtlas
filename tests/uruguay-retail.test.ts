import { expect, it } from 'vitest'
import { quote } from '../packages/calculator'

const at = new Date('2026-12-13T16:00:00Z')
const rows = (to: string, grams: number, card = false, day = '2026-12-13') =>
  quote('UY', to, card ? 'card' : 'letter', grams, day, at).rows
const prices = (to: string, grams: number) => rows(to, grams).map((r) => r.price / 100)

it('UY cash tariff pp.1, 4 and 5: full prices by group, not registration add-ons', () => {
  const examples = [
    ['UY', [40, 65, 85, 105, 145], [120, 135, 145, 150, 170]],
    ['AR', [100, 198, 396, 429, 627, 918, 1276], [231, 380, 523, 627, 842, 1144, 1524]],
    ['BR', [100, 198, 412, 544, 643, 919, 1298], [231, 396, 561, 765, 880, 1183, 1551]],
    ['US', [], [512, 765, 847, 1331, 1551, 1711, 2052]],
    ['CA', [100, 275, 567, 842, 963, 1150, 1529], [512, 765, 1034, 1370, 1601, 1749, 2294]],
    ['ES', [100, 292, 583, 853, 990, 1172, 1678], [539, 842, 1073, 1469, 1623, 1837, 2371]],
    ['KZ', [100, 308, 594, 902, 1073, 1276, 1837], [567, 875, 1150, 1524, 1711, 1909, 2448]],
    ['CN', [100, 336, 605, 1062, 1166, 1441, 1909], [594, 919, 1232, 1617, 2090, 2250, 2514]],
  ] as const
  for (const [to, ordinary, registered] of examples) {
    let start = 0
    registered.forEach((total, i) => {
      const end = [20, 100, 250, 500, 1000, 1500, 2000][i]!
      for (const g of [start + 0.001, end]) {
        expect(prices(to, g)).toEqual(to === 'US' ? [total] : [ordinary[i], total])
        for (const row of rows(to, g)) {
          expect(row.extra).toBe(0)
          expect(row.limit).toBe(end)
          expect(row.method).toBe('branch')
        }
      }
      start = end
    })
    expect(rows(to, start + 0.001)).toEqual([])
  }
})

it('UY p.16 intersects Dec 9 letter admission, never LT or a continent guess', () => {
  for (const to of ['RU', 'RS', 'TR', 'NU', 'WF']) expect(prices(to, 100)).toEqual([336, 919])
  for (const to of ['IE', 'KZ', 'FK']) expect(prices(to, 100)).toEqual([308, 875])
  for (const to of 'VE AS SA CU EC HN IR NI PR DO SD IQ CG CD TV HK MO NC'.split(' ')) {
    expect(rows(to, 20)).toEqual([])
    expect(rows(to, 20, true)).toEqual([])
  }
  expect(rows('US', 20).map((r) => r.service)).toEqual(['registered'])
  expect(rows('US', 20, true)).toEqual([])
  expect(rows('CN', 20, false, '2026-12-08')).toEqual([])
  expect(rows('CN', 20, false, '2026-12-09')).toHaveLength(2)
})

it('UY domestic first card bracket discloses the limit, foreign ordinary postcard uses p.5', () => {
  expect(rows('UY', 0, true).map((r) => [r.service, r.price, r.format])).toEqual([
    ['plain', 4000, '≤ 20 g'],
    ['registered', 12000, '≤ 20 g'],
  ])
  for (const to of ['AR', 'BO', 'CA', 'ES', 'GB', 'CN']) {
    const cards = rows(to, 0, true)
    expect(cards).toHaveLength(1)
    expect(cards[0]).toMatchObject({ service: 'plain', price: 10000, extra: 0 })
    expect(cards[0]?.source.endsWith('#page=5')).toBe(true)
  }
})
