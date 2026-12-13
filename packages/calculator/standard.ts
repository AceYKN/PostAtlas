import { rateBook } from '../schema'
import availability from '../postal-data/availability.json'
import data from '../postal-data/tariffs.json'
import type { Kind, Row } from './index'
import { z } from 'zod'
export type Book = z.infer<typeof rateBook>
export const books = Object.fromEntries(
  Object.entries(data).map(([k, v]) => [k, rateBook.parse(v)]),
) as Record<keyof typeof data, Book>

// Explicit sets for confirmed tariff bands. A destination absent here has no standard-table quote.
const countries = (s: string) => s.split(' ')
const europe = countries(
  'AL AD AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT MC NL MK NO PL PT RO SM SK SI ES SE CH GB VA RS ME BA MD',
)
const asia = countries(
  'BD BT BN KH CN HK IN ID JP KZ KG KR LA MO MY MV MN NP PK PH SG LK TW TH TJ TM UZ VN',
)
const pacific = countries('AU NZ FJ WS TO VU SB PG KI TV NR')
const latin = countries('AR BB BO BR BZ CL CO CR DO EC GT HN JM MX PA PY PE SR TT UY')
const africa = countries('DZ BW BJ BF CM CV CI EG ET GA GH KE MG MW MU MA NA NG RW SN ZA TZ TN UG ZM')
const overseas = [
  ...asia,
  ...pacific,
  ...africa,
  ...latin,
  ...countries('US CA AE BH IL JO KW OM QA SA'),
]
const groups: Record<string, string[]> = {
  europe,
  asia,
  overseas,
  international: [...europe, ...overseas],
  asiaPacific: [...asia, ...pacific],
  southAfricaAmerica: [...africa, ...latin],
  outsidePacific: [...europe, ...asia, ...africa, ...latin, 'US', 'CA'],
  europeAfricaLatin: [...europe, ...latin, ...africa],
}
function match(book: Book, to: string, kind: Kind) {
  const { code } = book
  // Select the product before searching zones: other products cannot shadow a letter rule.
  const rules = book.rules.filter((rule) => (rule.kind === 'printed') === (kind === 'printed'))
  if (code === to) return rules.filter((r) => r.to === 'domestic')
  // Specific exceptions override a broader zone.
  if (code === 'US' && ['PR', 'AS', 'GU', 'MP', 'VI', 'FM', 'PW', 'MH'].includes(to)) return []
  if (
    (code === 'CH' && to === 'LI') ||
    (code === 'LI' && to === 'CH') ||
    (code === 'IT' && ['SM', 'VA'].includes(to)) ||
    (code === 'FR' && ['AD', 'MC'].includes(to)) ||
    (code === 'ES' && to === 'AD')
  )
    return []
  if (code === 'SG' && ['AU', 'JP', 'NZ'].includes(to))
    return rules.filter((r) => r.to === 'international')
  if (code === 'TW' && to === 'CN') return rules.filter((r) => r.to === 'CN')
  const group =
    rules.find((r) => r.to.split(' ').includes(to))?.to ??
    rules.find((r) => groups[r.to]?.includes(to))?.to
  return rules.filter((r) => r.to === group)
}
export function limits(book: Book, to: string, kind: Kind = 'letter') {
  const grams = new Set<number>()
  for (const rule of match(book, to, kind)) {
    for (const [g] of rule.bands) grams.add(g)
    if (rule.airPer10) {
      for (let g = 10; g <= rule.bands.at(-1)![0]; g += 10) grams.add(g)
    }
    if (rule.step) {
      const [inc, , max] = rule.step
      for (let g = rule.bands.at(-1)![0] + inc; g <= max; g += inc) grams.add(g)
    }
  }
  return Array.from(grams).sort((a, b) => a - b)
}
export function standardQuote(
  book: Book,
  to: string,
  kind: Kind,
  g: number,
): { rows: Row[]; error?: 'outside' | 'unpriced' } {
  const rows: Row[] = []
  const card = kind === 'card'
  const rules = match(book, to, kind).filter((r) => !card || r.card !== undefined)
  // Senegal's public Courrier form validates whole grams only. A fraction
  // has no verified tariff here; do not treat truncation as an operator rule.
  if (!card && book.code === 'SN' && !Number.isInteger(g)) return { rows, error: 'unpriced' }
  // NIPOST: evidence covers whole grams. The international calculator starts at
  // 20 g; lighter letters are unverified, not an operator refusal.
  if (!card && book.code === 'NG' && (!Number.isInteger(g) || (to !== 'NG' && g < 20)))
    return { rows, error: 'unpriced' }
  // BPS publishes 0.1–20.0 g, 20.1–100.0 g, etc., with no rounding rule
  // for finer readings. This is an unknown rate, not a refusal to carry mail.
  if (!card && book.code === 'BB' && to === 'BB' && rules.length) {
    const bands = rules[0]!.bands
    const band = bands.findIndex(([max]) => g <= max)
    if (band >= 0 && g < (band ? bands[band - 1]![0] : 0) + 0.1) return { rows, error: 'unpriced' }
  }
  // Bangladesh Post's Air LETTER(R) table and calculator both require >= 0.01 g.
  // Check after matching so a missing destination remains unpriced, not outside.
  if (!card && book.code === 'BD' && to !== 'BD' && rules.length && g < 0.01)
    return { rows, error: 'outside' }
  for (const rule of rules) {
    if (book.code === 'TW' && availability.TW.ordinaryOnly.includes(to) && rule.service === 'registered')
      continue
    const last = rule.bands.at(-1)!
    let band = rule.bands.find(([limit]) => g <= limit)
    if (!band && rule.step && g <= rule.step[2]) {
      const [inc, fee] = rule.step
      const count = Math.ceil((g - last[0]) / inc)
      band = [last[0] + inc * count, last[1] + fee * count]
    }
    if (!card && !band) continue
    // Regional air surcharge starts at gram one, on top of the full basic band.
    if (!card && band && rule.airPer10) {
      const units = Math.ceil(g / 10)
      band = [Math.min(band[0], units * 10), band[1] + units * rule.airPer10]
    }
    // Taxed bands store the document subtotal, including weight increments.
    // The schema rules out stacked fees and fractional minor-unit VAT.
    const base = card ? rule.card! : band![1]
    const extra = rule.vatBps ? (base * rule.vatBps) / 10000 : (rule.extra ?? 0)
    const service = card
      ? (rule.cardService ?? (rule.service === 'localLetter' ? 'plain' : rule.service))
      : rule.service
    // The card's limit is a disclosure, not the hidden letter weight.
    const cardLimit = card && rule.cardMaxGrams ? '≤ ' + rule.cardMaxGrams + ' g' : ''
    rows.push({
      service,
      original: card ? cardLimit : rule.name,
      price: base + extra,
      extra,
      method: rule.method,
      proof:
        service === 'tracked'
          ? 'tracked'
          : book.code === 'ZA' && to === 'ZA' && service === 'registered'
            ? 'signed'
            : service === 'registered' || service.endsWith('Reg')
              ? 'depends'
              : 'none',
      extraSource: rule.extraSource,
      source:
        (card ? rule.cardSource : undefined) ??
        rule.source ??
        (book.code === to ? book.domestic : book.international),
      limit: card ? null : band![0],
      format: card ? [rule.cardFormat, cardLimit].filter(Boolean).join(' · ') : (rule.format ?? ''),
    })
  }
  if (!rows.length) {
    // Some sources establish a price for only part of the weight range. An empty
    // result beyond that coverage says nothing about whether the item is accepted.
    const unknown = !rules.length || (!card && rules.some((r) => r.afterLastBand === 'unpriced'))
    return { rows, error: unknown ? 'unpriced' : 'outside' }
  }
  return { rows: rows.sort((a, b) => a.price - b.price) }
}
