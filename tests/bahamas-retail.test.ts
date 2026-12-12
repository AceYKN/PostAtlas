import { expect, it } from 'vitest'
import { units } from '../packages/calculator'
import { fixtureQuote as quote } from './fixtureClock'
const day = '2026-12-13'
const checks: [string, string, 'letter' | 'card', number, number[]][] = [
  ['BS', 'BS', 'card', 0, [15]],
  ['BS', 'BS', 'letter', 1, [15]],
  ['BS', 'BS', 'letter', 28.349523125, [15]],
  ['BS', 'BS', 'letter', 28.35, [30]],
  ['BS', 'BS', 'letter', 29, [30]],
  ['BS', 'BS', 'letter', 56.69904625, [30]],
  ['BS', 'BS', 'letter', 56.7, [45]],
  ['BS', 'BS', 'letter', 1814.36948, [960]],
  ['BS', 'BS', 'letter', 1814.369481, []],
  ['BS', 'CA', 'card', 0, [35, 50]],
  ['BS', 'CA', 'letter', 14.1747615625, [50, 65, 215]],
  ['BS', 'CA', 'letter', 14.175, [50, 130, 280]],
  ['BS', 'CA', 'letter', 28.349523125, [50, 130, 280]],
  ['BS', 'CA', 'letter', 28.35, [110, 195, 345]],
  ['BS', 'CA', 'letter', 1814.36948, [1225, 8320, 8470]],
  ['BS', 'CA', 'letter', 1814.369481, []],
  ['BS', 'GB', 'card', 0, [35, 50]],
  ['BS', 'GB', 'letter', 14.1747615625, [50, 70, 220]],
  ['BS', 'GB', 'letter', 14.175, [50, 140, 290]],
  ['BS', 'GB', 'letter', 28.349523125, [50, 140, 290]],
  ['BS', 'GB', 'letter', 28.35, [110, 210, 360]],
  ['BS', 'GB', 'letter', 1814.36948, [1225, 8960, 9110]],
  ['BS', 'GB', 'letter', 1814.369481, []],
  ['BS', 'IE', 'card', 0, [35, 50]],
  ['BS', 'IE', 'letter', 14.1747615625, [50, 70, 220]],
  ['BS', 'IE', 'letter', 14.175, [50, 140, 290]],
  ['BS', 'IE', 'letter', 28.349523125, [50, 140, 290]],
  ['BS', 'IE', 'letter', 28.35, [110, 210, 360]],
  ['BS', 'IE', 'letter', 1814.36948, [1225, 8960, 9110]],
  ['BS', 'IE', 'letter', 1814.369481, []],
  ['BS', 'IS', 'card', 0, [35, 50]],
  ['BS', 'IS', 'letter', 14.1747615625, [50, 70, 220]],
  ['BS', 'IS', 'letter', 14.175, [50, 140, 290]],
  ['BS', 'IS', 'letter', 28.349523125, [50, 140, 290]],
  ['BS', 'IS', 'letter', 28.35, [110, 210, 360]],
  ['BS', 'IS', 'letter', 1814.36948, [1225, 8960, 9110]],
  ['BS', 'IS', 'letter', 1814.369481, []],
  ['BS', 'MT', 'card', 0, [35, 50]],
  ['BS', 'MT', 'letter', 14.1747615625, [50, 70, 220]],
  ['BS', 'MT', 'letter', 14.175, [50, 140, 290]],
  ['BS', 'MT', 'letter', 28.349523125, [50, 140, 290]],
  ['BS', 'MT', 'letter', 28.35, [110, 210, 360]],
  ['BS', 'MT', 'letter', 1814.36948, [1225, 8960, 9110]],
  ['BS', 'MT', 'letter', 1814.369481, []],
  ['BS', 'BM', 'card', 0, [35, 50]],
  ['BS', 'BM', 'letter', 14.1747615625, [50, 70, 220]],
  ['BS', 'BM', 'letter', 14.175, [50, 140, 290]],
  ['BS', 'BM', 'letter', 28.349523125, [50, 140, 290]],
  ['BS', 'BM', 'letter', 28.35, [110, 210, 360]],
  ['BS', 'BM', 'letter', 1814.36948, [1225, 8960, 9110]],
  ['BS', 'BM', 'letter', 1814.369481, []],
  ['BS', 'FK', 'card', 0, [35, 50]],
  ['BS', 'FK', 'letter', 14.1747615625, [50, 70, 220]],
  ['BS', 'FK', 'letter', 14.175, [50, 140, 290]],
  ['BS', 'FK', 'letter', 28.349523125, [50, 140, 290]],
  ['BS', 'FK', 'letter', 28.35, [110, 210, 360]],
  ['BS', 'FK', 'letter', 1814.36948, [1225, 8960, 9110]],
  ['BS', 'FK', 'letter', 1814.369481, []],
  ['BS', 'AU', 'card', 0, [35, 50]],
  ['BS', 'AU', 'letter', 14.1747615625, [50, 80, 230]],
  ['BS', 'AU', 'letter', 14.175, [50, 160, 310]],
  ['BS', 'AU', 'letter', 28.349523125, [50, 160, 310]],
  ['BS', 'AU', 'letter', 28.35, [110, 240, 390]],
  ['BS', 'AU', 'letter', 1814.36948, [1225, 10240, 10390]],
  ['BS', 'AU', 'letter', 1814.369481, []],
  ['BS', 'NZ', 'card', 0, [35, 50]],
  ['BS', 'NZ', 'letter', 14.1747615625, [50, 80, 230]],
  ['BS', 'NZ', 'letter', 14.175, [50, 160, 310]],
  ['BS', 'NZ', 'letter', 28.349523125, [50, 160, 310]],
  ['BS', 'NZ', 'letter', 28.35, [110, 240, 390]],
  ['BS', 'NZ', 'letter', 1814.36948, [1225, 10240, 10390]],
  ['BS', 'NZ', 'letter', 1814.369481, []],
  ['BS', 'US', 'letter', 14, []],
  ['BS', 'US', 'card', 0, []],
  ['BS', 'PR', 'letter', 14, []],
  ['BS', 'PR', 'card', 0, []],
  ['BS', 'VI', 'letter', 14, []],
  ['BS', 'VI', 'card', 0, []],
  ['BS', 'CN', 'letter', 14, []],
  ['BS', 'CN', 'card', 0, []],
  ['BS', 'JP', 'letter', 14, []],
  ['BS', 'JP', 'card', 0, []],
  ['BS', 'FR', 'letter', 14, []],
  ['BS', 'FR', 'card', 0, []],
  ['BS', 'RU', 'letter', 14, []],
  ['BS', 'RU', 'card', 0, []],
  ['BS', 'ZA', 'letter', 14, []],
  ['BS', 'ZA', 'card', 0, []],
  ['BS', 'MX', 'letter', 14, []],
  ['BS', 'MX', 'card', 0, []],
  ['BS', 'AR', 'letter', 14, []],
  ['BS', 'AR', 'card', 0, []],
  ['BS', 'AQ', 'letter', 14, []],
  ['BS', 'AQ', 'card', 0, []],
  ['BS', 'CA', 'letter', 113.3980925, [110, 520, 670]],
  ['BS', 'CA', 'letter', 113.398093, [220, 585, 735]],
  ['BS', 'CA', 'letter', 226.796185, [220, 1040, 1190]],
  ['BS', 'CA', 'letter', 226.796186, [430, 1105, 1255]],
  ['BS', 'CA', 'letter', 453.59237, [430, 2080, 2230]],
  ['BS', 'CA', 'letter', 453.592371, [750, 2145, 2295]],
  ['BS', 'CA', 'letter', 907.18474, [750, 4160, 4310]],
  ['BS', 'CA', 'letter', 907.184741, [1225, 4225, 4375]],
]
it('checks Bahamas First and Fourth Schedules without pricing inter-island air or domestic registration', () => {
  for (const [from, to, kind, g, prices] of checks) {
    const rows = quote(from, to, kind, g, day).rows
    expect(
      rows.map((r) => r.price),
      [from, to, kind, g].join(' '),
    ).toEqual(prices)
    if (!prices.length) continue
    expect(rows.map((r) => r.service)).toEqual(
      to === 'BS' ? ['sea'] : kind === 'card' ? ['sea', 'air'] : ['sea', 'air', 'registered'],
    )
    if (kind === 'letter' && to !== 'BS') {
      expect(rows[2].extra).toBe(150)
      expect(rows[2].extraSource).toMatch(/1973-0084\.pdf#page=8$/)
      expect(rows[2].method).toBe('desk')
    }
  }
})
it('matches half-ounce, ounce and pound conversion to every inclusive Bahamas threshold', () => {
  for (let n = 1; n <= 128; n++) {
    const byUnit = (n / 2) * units.oz
    const byDecimal = (n * 141747615625) / 1e10
    const cost = (g: number) =>
      quote('BS', 'CA', 'letter', g, day).rows.find((r) => r.service === 'air')?.price
    expect(cost(byUnit)).toBe(n * 65)
    expect(cost(byDecimal)).toBe(n * 65)
    expect(cost(byUnit + 0.000001)).toBe(n === 128 ? undefined : (n + 1) * 65)
    if (n % 32 === 0) expect(cost((n / 32) * units.lb)).toBe(n * 65)
  }
})
it('does not promise future or historic prices on a Bahamas snapshot', () => {
  for (const when of ['2026-12-11', '2027-01-01']) {
    expect(quote('BS', 'BS', 'letter', 20, when).rows).toEqual([])
    expect(quote('BS', 'GB', 'letter', 20, when).rows).toEqual([])
    expect(quote('BS', 'NZ', 'card', 0, when).rows).toEqual([])
  }
})
