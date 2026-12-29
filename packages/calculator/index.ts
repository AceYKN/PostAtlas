import audit from '../postal-data/audit.json'
import { selectRevision, type TariffReviewDates, type tariffWindow } from './tariffWindow'
import revisions from '../postal-data/revisions.json'
import { standardRevisions, germanyRevisions, revisionSchema } from '../schema'
import type { z } from 'zod'
import { chinaTariff } from './chinaReference'
import { books, limits, standardQuote } from './standard'
import availability from '../postal-data/availability.json'
import directory from '../postal-data/directory.json'
import { japan, germany, britain, postalSuspensions } from '../schema'
import japanData from '../postal-data/JP.json'
import germanData from '../postal-data/DE.json'
import britishData from '../postal-data/GB.json'
import areas from '../postal-data/areas.json'
import { tariffAmount } from './money'

const jp = japan.parse(japanData),
  de = germany.parse(germanData),
  gb = britain.parse(britishData)
export const operators = { JP: jp, DE: de, GB: gb, ...books }
export type Origin = keyof typeof operators
export type Kind = 'letter' | 'card' | 'printed'
type Proof = 'none' | 'partial' | 'tracked' | 'signed' | 'receipt' | 'depends'
export type Method = 'box' | 'desk' | 'label' | 'branch'
export type Service =
  | 'economy'
  | 'priority'
  | 'localLetter'
  | 'otherLetter'
  | 'localLetterReg'
  | 'otherLetterReg'
  | 'localPrinted'
  | 'otherPrinted'
  | 'localPrintedReg'
  | 'otherPrintedReg'
  | 'tracked'
  | 'air'
  | 'sea'
  | 'plain'
  | 'registered'
  | 'recorded'
  | 'simple'
  | 'drop'
  | 'first'
  | 'second'
  | 'signed1'
  | 'signed2'
  | 'standard'
  | 'trackedSigned'
export type Row = {
  service: Service
  original: string
  price: number
  extra: number
  method: Method
  proof: Proof
  source: string
  extraSource?: string
  limit: number | null
  days?: string
  format: string
}
type Result = {
  rows: Row[]
  error?: 'outside' | 'suspended' | 'unpriced' | 'invalid'
  // A dated rate does not establish live acceptance. Only "current" rates can
  // participate in today's comparisons; past/announced prices keep their basis.
  timing?: ReturnType<typeof tariffWindow>
}
export const units = { g: 1, kg: 1000, oz: 28.349523125, lb: 453.59237 }
export function origin(value: string): value is Origin {
  return Object.hasOwn(operators, value)
}
type Edition = {
  book: (typeof operators)[Origin] | z.infer<typeof germanyRevisions>[number]['book']
  review: TariffReviewDates
  fixture?: z.infer<typeof standardRevisions>[number]['fixture']
}
// Isolate a malformed chain to its own origin. Never silently skip a bad entry.
const chains = new Map(
  Object.entries(revisions).map(([code, raw]) => {
    const parsed = revisionSchema(code).safeParse(raw)
    return [code, parsed.success ? parsed.data : null] as const
  }),
)
export function tariffFor(from: Origin, date?: string, now = new Date()) {
  return selectRevision<Edition>(
    { book: operators[from], review: audit.origins[from] },
    chains.has(from) ? chains.get(from)! : [],
    now,
    date,
  )
}
export function bands(
  from: string,
  to: string,
  date?: string,
  now = new Date(),
  kind: Kind = 'letter',
): number[] {
  if (kind === 'printed') {
    if (from !== 'CN' || to !== from) return []
    const {
      edition: { book },
      timing,
    } = tariffFor(from, date, now)
    return timing.kind !== 'unavailable' && 'rules' in book ? limits(book, to, kind) : []
  }
  if (origin(from) && chains.has(from)) {
    const {
      edition: { book },
      timing,
    } = tariffFor(from, date, now)
    if (timing.kind === 'unavailable') return []
    if ('localFormats' in book)
      return regularDestination(to)
        ? (to === from ? book.localFormats : book.foreignFormats).map((f) => f.grams)
        : []
    if (book.code === 'DE' && 'weights' in book) return book.weights
    return 'rules' in book ? limits(book, to) : []
  }
  if (origin(from)) {
    const book = operators[from]
    if ('rules' in book) return limits(book, to)
  }
  if (from === 'JP') return to === 'JP' ? [jp.standardLimit] : jp.weights
  if (from === 'DE') return de.weights
  return from === 'GB' ? [gb.limit] : []
}
function regularDestination(to: string) {
  if (typeof to !== 'string' || !Object.hasOwn(areas, to)) return false
  const dest = directory.entries[to as keyof typeof directory.entries]
  return !!dest?.operator && !('mode' in dest && dest.mode === 'special')
}
export function referenceTariffs(
  from: string,
  to: string,
  kind: Kind,
  grams: number | null,
  date?: string,
  now = new Date(),
) {
  if (from !== 'CN' || !regularDestination(to) || (kind !== 'card' && kind !== 'letter')) return
  return chinaTariff(to, kind, grams, date, now)
}
const gbSuspensions = postalSuspensions.parse(availability.GB.suspended)
const czSuspensions = postalSuspensions.parse(availability.CZ.suspended)
export function serviceInterruption(periods: typeof gbSuspensions, destination: string, day: string) {
  const stop = periods.find(
    ({ to, since, resumed }) => to === destination && day >= since && (!resumed || day < resumed),
  )
  if (!stop) return
  // A month-only onset gives no exact day. Withhold the quote in that month
  // without claiming the suspension was already in effect on a specific day.
  return day.slice(0, 7) === stop.since ? 'unpriced' : 'suspended'
}
// A rectangular paper envelope, not a bare postcard. The sender must explicitly
// confirm greeting-only contents, sealing and identification at posting.
export type JapanEnvelope = {
  length: number
  width: number
  thickness: number
  greeting: boolean
}

export type GermanEnvelope = { length: number; width: number; thickness: number; documents: true }

export function quote(
  from: string,
  to: string,
  kind: Kind,
  grams: number,
  date?: string,
  now = new Date(),
  envelope?: JapanEnvelope | GermanEnvelope,
): Result {
  const rows: Row[] = []
  const reject = (error: Result['error']): Result => ({ rows: [], error })
  if (typeof from !== 'string' || !origin(from) || !regularDestination(to)) return reject('unpriced')
  // No letter-rate fallback for other products, even on bespoke or suspended routes.
  if (kind === 'printed') {
    if (from !== 'CN' || to !== from) return reject('unpriced')
  } else if (kind !== 'letter' && kind !== 'card') return reject('unpriced')
  if (
    envelope !== undefined &&
    (!envelope ||
      kind !== 'letter' ||
      !(
        (from === 'JP' && to !== from && 'greeting' in envelope) ||
        (from === 'DE' && 'documents' in envelope && envelope.documents === true)
      ))
  )
    return reject('unpriced')
  const local = from === to,
    card = kind === 'card'
  if (!card && (!Number.isFinite(grams) || grams <= 0)) return reject('invalid')
  const {
    edition: { book },
    timing,
  } = tariffFor(from, date, now)
  // Dated operator bulletins can establish a nationwide stop
  // even before the tariff was observed, never a price for that earlier day.
  if (from === 'GB' || from === 'CZ') {
    const day =
      timing.kind !== 'unavailable'
        ? timing.postingDay
        : timing.reason === 'before-observation'
          ? date
          : undefined
    const stops = from === 'GB' ? gbSuspensions : czSuspensions
    if (day) {
      const interruption = serviceInterruption(stops, to, day)
      if (interruption) {
        // A tariff renewal is not evidence of either a continuing stop or a reopening.
        if (from === 'CZ' && day > availability.CZ.recheck) return reject('unpriced')
        return reject(interruption)
      }
    }
  }
  if (timing.kind === 'unavailable') return { rows, error: 'unpriced', timing }
  // A present-day destination list cannot establish historical suspensions
  // outside its own snapshot, or override a missing tariff window.
  if (from === 'US' && availability.US.suspended.includes(to)) return reject('suspended')
  if (from === 'TW' && !local && !availability.TW.airLetters.includes(to)) return reject('unpriced')
  if ('rules' in book) {
    const result = standardQuote(book, to, kind, grams)
    return result.rows.length ? { ...result, timing } : result
  }
  if (book.review !== 'reviewed' || (from === 'DE' && timing.postingDay < '2026-01-01'))
    return reject('unpriced')
  if (!local && from === 'GB' && ['GG', 'IM', 'JE'].includes(to)) return reject('unpriced')
  const weights = bands(from, to, date, now)
  const i = card ? 0 : weights.findIndex((limit) => grams <= limit)
  if (i < 0) return reject('outside')
  if (from === 'DE' && envelope && !('localFormats' in book)) return reject('unpriced')
  const limit = card ? null : weights[i]
  function add(
    service: Service,
    original: string,
    base: number,
    method: Method,
    proof: Proof,
    source: string,
    format: string,
    extra = 0,
    extraSource?: string,
    days?: string,
    bandLimit = limit,
  ) {
    rows.push({
      service,
      original,
      price: base + extra,
      extra,
      method,
      proof,
      source,
      format,
      limit: bandLimit,
      extraSource,
      days,
    })
  }
  if (from === 'JP') {
    let format = card
      ? local
        ? '140–154 × 90–107 mm · 2–6 g'
        : ''
      : grams <= 50
        ? '140–235 × 90–120 × ≤10 mm'
        : 'L ≤ 600 mm · L + W + H ≤ 900 mm'
    if (local) {
      const amount = card ? jp.card : jp.letter
      add('plain', card ? '通常はがき' : '定形郵便物', amount, 'box', 'none', jp.domestic, format)
      add(
        'recorded',
        '特定記録',
        amount,
        'desk',
        'tracked',
        jp.domestic,
        format,
        jp.recordFee,
        jp.recorded,
      )
      add(
        'simple',
        '簡易書留',
        amount,
        'desk',
        'receipt',
        jp.domestic,
        format,
        jp.simpleFee,
        jp.registered,
      )
      add(
        'registered',
        '一般書留',
        amount,
        'desk',
        'tracked',
        jp.domestic,
        format,
        jp.registerFee,
        jp.registered,
      )
    } else {
      const zone = jp.zones[to]
      if (!zone) return reject('unpriced')
      const source = jp.home + 'send/oversea/charge/list-normal/zone' + zone + '_en.html'
      let greeting = false
      let nonstandard50 = false
      if (envelope !== undefined && 'greeting' in envelope) {
        if (!envelope || typeof envelope.greeting !== 'boolean') return reject('invalid')
        const { length, width, thickness } = envelope
        if (![length, width, thickness].every((x) => Number.isFinite(x) && x > 0))
          return reject('invalid')
        const long = Math.max(length, width)
        const short = Math.min(length, width)
        if (
          long < 140 ||
          short < 90 ||
          Math.max(long, thickness) > 600 ||
          long + short + thickness > 900
        )
          return reject('outside')
        if (timing.postingDay < jp.airEnvelope.checked) return reject('unpriced')
        greeting = envelope.greeting && grams <= 25
        nonstandard50 =
          !greeting && grams <= jp.standardLimit && (long > 235 || short > 120 || thickness > 10)
        if (greeting || nonstandard50) format = 'L ≤ 600 mm · L + W + H ≤ 900 mm'
      }
      // A declaration may be verbal, and a nonstandard envelope may not fit
      // a street box. Recommend a branch; this is not a counter-only rule.
      const handover =
        greeting || nonstandard50 || (!card && grams > jp.standardLimit) ? 'branch' : 'box'
      if (jp.air.includes(to)) {
        const cost = card
          ? jp.airCard
          : nonstandard50
            ? jp.airEnvelope.nonstandard50[zone - 1]
            : jp.prices[zone - 1][i]
        const airLimit = nonstandard50 ? jp.standardLimit : limit
        const airName = greeting
          ? '航空便・グリーティングカード'
          : nonstandard50
            ? '航空便・定形外'
            : '航空便'
        add('air', airName, cost, handover, 'none', source, format, 0, undefined, undefined, airLimit)
        if (!card)
          add(
            'registered',
            '航空便・書留',
            cost,
            'desk',
            'depends',
            source,
            format,
            jp.foreignFee,
            jp.foreignRegistered,
            undefined,
            airLimit,
          )
      }
      // The greeting product is air only. Surface letters retain the original
      // 25/50 g weight breaks irrespective of their standard/nonstandard size.
      if (!greeting && jp.surface.includes(to))
        add('sea', '船便', card ? jp.surfaceCard : jp.seaPrices[i], handover, 'none', source, format)
      if (!rows.length) return reject(greeting ? 'unpriced' : 'suspended')
    }
  }
  if ('localFormats' in book) {
    const forms = local ? book.localFormats : book.foreignFormats
    let pos = i
    if (envelope && 'documents' in envelope) {
      const { length, width, thickness } = envelope
      if (![length, width, thickness].every((n) => Number.isFinite(n) && n > 0)) return reject('invalid')
      const l = Math.max(length, width),
        w = Math.min(length, width)
      pos = forms.findIndex(
        (f) =>
          grams <= f.grams &&
          l >= f.length[0] &&
          l <= f.length[1] &&
          w >= f.width[0] &&
          w <= f.width[1] &&
          thickness <= f.thickness &&
          (!f.ratio || 10 * l >= 14 * w),
      )
      if (pos < 0) return reject('outside')
    }
    const f = forms[pos]
    const source = local ? book.domestic : book.international
    const cost = card ? (local ? book.localCard : book.foreignCard) : f.minor
    const format = card
      ? '140–235 × 90–125 mm · L ≥ 1.4 W · 150–500 g/m²'
      : f.length.join('–') +
        ' × ' +
        f.width.join('–') +
        ' × ≤' +
        f.thickness +
        ' mm' +
        (f.ratio ? ' · L ≥ 1.4 W' : '')
    const bandLimit = card ? null : f.grams
    add(
      'plain',
      card ? 'Postkarte' : f.name,
      cost,
      'box',
      'partial',
      source,
      format,
      0,
      undefined,
      undefined,
      bandLimit,
    )
    if (local)
      add(
        'drop',
        'Einschreiben Einwurf',
        cost,
        'label',
        'tracked',
        source,
        format,
        book.dropFee,
        de.registered,
        undefined,
        bandLimit,
      )
    add(
      'registered',
      local ? 'Einschreiben' : 'Einschreiben International',
      cost,
      'label',
      local ? 'signed' : 'depends',
      source,
      format,
      local ? book.registerFee : book.foreignFee,
      local ? de.registered : book.international,
      undefined,
      bandLimit,
    )
  } else if (from === 'DE') {
    const cost = (local ? de.local : de.abroad)[i]
    const source = local ? de.domestic : de.international
    const format = card
      ? '140–235 × 90–125 mm · 150–500 g/m²'
      : [
          '140–235 × 90–125 × ≤5 mm',
          (local ? '100–235 × 70–125' : '140–235 × 90–125') + ' × ≤10 mm',
          '≤353 × 250 × 20 mm',
          '≤353 × 250 × 50 mm',
        ][i]
    const shape = !card && i > 1 ? format : format + ' · L ≥ 1.4 W'
    add(
      'plain',
      card ? 'Postkarte' : ['Standardbrief', 'Kompaktbrief', 'Großbrief', 'Maxibrief'][i],
      cost,
      'box',
      'partial',
      source,
      shape,
    )
    if (local)
      add(
        'drop',
        'Einschreiben Einwurf',
        cost,
        'label',
        'tracked',
        source,
        shape,
        de.dropFee,
        de.registered,
      )
    add(
      'registered',
      local ? 'Einschreiben' : 'Einschreiben International',
      cost,
      'label',
      local ? 'signed' : 'depends',
      source,
      shape,
      local ? de.registerFee : de.foreignFee,
      local ? de.registered : de.foreignRegistered,
    )
  }
  if (from === 'GB') {
    const format = '≤240 × 165 × 5 mm'
    if (local) {
      add('second', '2nd Class', gb.second, 'box', 'none', gb.domestic, format, 0, undefined, '2–3')
      add('first', '1st Class', gb.first, 'box', 'none', gb.domestic, format, 0, undefined, '1')
      add(
        'signed2',
        '2nd Class Signed For',
        gb.second,
        'branch',
        'signed',
        gb.domestic,
        format,
        gb.signFee,
      )
      add(
        'signed1',
        '1st Class Signed For',
        gb.first,
        'branch',
        'signed',
        gb.domestic,
        format,
        gb.signFee,
      )
    } else {
      add('standard', 'International Standard', gb.standard, 'branch', 'none', gb.international, format)
      if (!card && gb.trackedDestinations.includes(to))
        add(
          'trackedSigned',
          'International Tracked & Signed',
          gb.tracked,
          'branch',
          'signed',
          gb.foreignTracked,
          format,
          0,
          undefined,
          '3–4',
        )
    }
  }
  return { rows: rows.sort((a, b) => a.price - b.price), timing }
}
export function priceLabel(value: number, from: Origin, lang: string) {
  return tariffAmount(value, operators[from].currency, lang)
}
