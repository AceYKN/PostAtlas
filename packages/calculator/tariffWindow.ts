// Temporal eligibility for ONE immutable source revision, not a price or proof of acceptance.
// The release gate and runtime share this decision, including offline lookups.
export type TariffBookDates = {
  code: string
  checked: string
  zone?: string
  validFrom?: string
  expiry?: string
}

export type TariffReviewDates = {
  date: string
  recheck: string
  // Optional for migration. Do not invent a midnight observation or derive a published
  // effective date from checked, validFrom or expiry. Supply a whole-book period only
  // when the cited document covers all its rows. Otherwise split the revisions first.
  period?: {
    observedAt: string // actual UTC instant, e.g. 2026-12-12T18:29:25.864Z
    source: string
    locator: string
    effectiveFrom?: string
    effectiveThrough?: string // last official day, inclusive
  }
}

const dedicatedZones: Record<string, string> = {
  JP: 'Asia/Tokyo',
  DE: 'Europe/Berlin',
  GB: 'Europe/London',
}
const formatters = new Map<string, Intl.DateTimeFormat>()
function localDay(instant: Date, zone: string) {
  let format = formatters.get(zone)
  if (!format) {
    format = new Intl.DateTimeFormat('sv-SE', {
      timeZone: zone,
      calendar: 'gregory',
      numberingSystem: 'latn',
    })
    formatters.set(zone, format)
  }
  return format.format(instant)
}

function day(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false
  const d = new Date(value + 'T00:00:00Z')
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value
}

function observation(value: string) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?Z$/.test(value) ||
    !day(value.slice(0, 10))
  )
    return
  return new Date(value)
}

function citation(value: string) {
  if (typeof value !== 'string' || !URL.canParse(value)) return false
  const u = new URL(value)
  return u.protocol === 'https:' && !u.username && !u.password
}

function unavailable(reason: string) {
  return { kind: 'unavailable' as const, reason }
}

// Pass the clock in, so tests, live releases and later offline lookups can use the
// same decision. A historical match must never enable live recommendations.
export function tariffWindow(
  book: TariffBookDates,
  review: TariffReviewDates | undefined,
  now: Date,
  requestedDay?: string,
) {
  if (
    !review ||
    !Number.isFinite(now.getTime()) ||
    !day(review.date) ||
    !day(review.recheck) ||
    book.checked !== review.date ||
    (book.validFrom !== undefined && !day(book.validFrom)) ||
    (book.expiry !== undefined && !day(book.expiry)) ||
    (book.validFrom && book.expiry && book.validFrom > book.expiry)
  )
    return unavailable('invalid-review')
  const zone = dedicatedZones[book.code] ?? book.zone
  if (typeof zone !== 'string' || !zone) return unavailable('invalid-zone')
  const period = review.period
  const at = period && observation(period.observedAt)
  if (
    period !== undefined &&
    (!period ||
      !at ||
      !citation(period.source) ||
      typeof period.locator !== 'string' ||
      !period.locator.trim() ||
      (period.effectiveFrom !== undefined && !day(period.effectiveFrom)) ||
      (period.effectiveThrough !== undefined && !day(period.effectiveThrough)) ||
      (period.effectiveFrom &&
        period.effectiveThrough &&
        period.effectiveFrom > period.effectiveThrough) ||
      (period.effectiveFrom && book.expiry && period.effectiveFrom > book.expiry) ||
      (period.effectiveThrough && book.validFrom && period.effectiveThrough < book.validFrom))
  )
    return unavailable('invalid-period')
  // The legacy ledger records review days in Taipei, NOT at the origin or in UTC.
  // Recheck and posting cutoffs below are inclusive local days at the origin.
  if (at && localDay(at, 'Asia/Taipei') !== review.date) return unavailable('observation-mismatch')
  if (review.date > localDay(now, 'Asia/Taipei') || (at && at > now))
    return unavailable('review-in-future')
  let today: string
  let observedDay: string
  try {
    today = localDay(now, zone)
    const earliest = localDay(at ?? new Date(review.date + 'T00:00:00+08:00'), zone)
    if (review.recheck < earliest) return unavailable('invalid-review')
    // Without an instant, a *past* posting day must be at least the local date at
    // the close of the review day. This is a conservative lower bound, not an
    // assertion that the document was seen at 23:59. Current verified fixtures
    // are already available even if the western origin is still one day behind.
    observedDay = localDay(at ?? new Date(review.date + 'T23:59:59.999+08:00'), zone)
  } catch {
    return unavailable('invalid-zone')
  }
  const postingDay = requestedDay === undefined ? today : requestedDay
  if (!day(postingDay)) return unavailable('invalid-posting-date')
  if (period?.effectiveFrom && postingDay < period.effectiveFrom) return unavailable('not-yet-effective')
  if (period?.effectiveThrough && postingDay > period.effectiveThrough)
    return unavailable('official-end')
  if (book.validFrom && postingDay < book.validFrom) return unavailable('before-supported-range')
  if (book.expiry && postingDay > book.expiry) return unavailable('after-supported-range')
  if (postingDay > review.recheck) return unavailable('recheck-required')
  if (postingDay < today && !period?.effectiveFrom && postingDay < observedDay)
    return unavailable('before-observation')
  // A future announced revision is not a forecast extending an open-ended snapshot.
  if (
    postingDay > today &&
    (!period?.effectiveFrom || (period.effectiveFrom <= today && !period.effectiveThrough))
  )
    return unavailable('no-announced-period')
  const kind = postingDay === today ? 'current' : postingDay < today ? 'historical' : 'scheduled'
  return {
    kind,
    postingDay,
    basis: period?.effectiveFrom ? 'published' : 'observed',
    effectiveFrom: period?.effectiveFrom,
    effectiveThrough: period?.effectiveThrough,
    checked: book.checked,
    recheck: review.recheck,
    period: period && { ...period },
  } as const
}

type Edition = {
  book: TariffBookDates & { currency: string }
  review: TariffReviewDates
}

// Append whole *standard* books, ordered by the official local start, never by
// review date or upload order. An internal recheck/expiry is not an official end.
// A new start supersedes an open-ended snapshot even if its recheck is later.
export function revisionIssue(base: Edition, editions: readonly Edition[]) {
  if (!Array.isArray(editions)) return 'invalid-revisions'
  let previous = base
  for (const edition of editions) {
    const book = edition?.book
    const start = edition?.review?.period?.effectiveFrom
    if (
      !book ||
      !day(start) ||
      !(base.book.zone ?? dedicatedZones[base.book.code]) ||
      book.code !== base.book.code ||
      book.zone !== (base.book.zone ?? dedicatedZones[base.book.code]) ||
      book.currency !== base.book.currency ||
      (Object.hasOwn(dedicatedZones, book.code) &&
        !(book.code === 'DE' && 'localFormats' in book && 'foreignFormats' in book))
    )
      return 'invalid-revision'
    const prior = previous.review?.period
    if (
      (prior?.effectiveFrom && start <= prior.effectiveFrom) ||
      (prior?.effectiveThrough && start <= prior.effectiveThrough) ||
      (previous.book.validFrom && start <= previous.book.validFrom)
    )
      return 'conflicting-revisions'
    previous = edition
  }
}

// Choose the owner of a *day* before checking its eligibility, route or product.
// A gap, omitted service, stale review or invalid successor never revives older rates.
// This is also imported directly by the Node release gate and projection tool.
export function selectRevision<T extends Edition>(
  base: T,
  editions: readonly T[] | null,
  now: Date,
  requestedDay?: string,
) {
  const unavailableSelection = (reason: string) => ({ edition: base, timing: unavailable(reason) })
  if (!Array.isArray(editions)) return unavailableSelection('invalid-revisions')
  let edition = base
  if (editions.length) {
    const issue = revisionIssue(base, editions)
    if (issue) return unavailableSelection(issue)
    if (!Number.isFinite(now.getTime())) return unavailableSelection('invalid-review')
    let postingDay
    try {
      postingDay =
        requestedDay === undefined
          ? localDay(now, base.book.zone ?? dedicatedZones[base.book.code])
          : requestedDay
    } catch {
      return unavailableSelection('invalid-zone')
    }
    if (!day(postingDay)) return unavailableSelection('invalid-posting-date')
    for (const next of editions) {
      if (next.review.period!.effectiveFrom! > postingDay) break
      edition = next
    }
  }
  return { edition, timing: tariffWindow(edition.book, edition.review, now, requestedDay) }
}
