// The catalogue and the priced services have different inclusion rules. Read the
// same files shipped to browsers and replay independently recorded price cases.
import './check-guides.mjs'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import isoCountries from 'i18n-iso-countries'
import { tariffWindow } from '../packages/calculator/tariffWindow.ts'
import { read, members, audit, tables, dedicated, snapshot } from './tariffSnapshot.mjs'
const digest = (data) => createHash('sha256').update(JSON.stringify(data)).digest('hex')
const iso = Object.keys(isoCountries.getAlpha2Codes()).filter((k) => k !== 'XK')
const directory = read('directory.json')
const report = process.argv.includes('--report')
const now = new Date()
if (members.size !== 193 || [...members].some((code) => !iso.includes(code)))
  throw new Error('Review the UN membership snapshot against ISO country codes')
const withheld = []
const web = (url) => typeof url === 'string' && url.startsWith('https://')
const covered = iso.filter((code) => {
  const record = directory.entries[code]
  if (!record) return false
  const area = record.operator?.trim() || ['reserve', 'station', 'island'].includes(record.mode)
  return (
    area &&
    (web(record.source) ||
      (web(directory.register) &&
        Number.isInteger(record.page) &&
        record.page >= 1 &&
        record.page <= 21))
  )
})
function audited(code, { book, fixture, review }) {
  if (!fixture || !review || !book) return false
  // Migration: keep the exact legacy digest until dated evidence is introduced.
  // With a period, bind its source, dates and recheck cutoff to the new review.
  const reviewed =
    review.period === undefined
      ? [book, fixture]
      : [book, fixture, review.date, review.recheck, review.period]
  return (
    iso.includes(code) &&
    book.code === code &&
    fixture &&
    book.currency === fixture.currency &&
    (dedicated.includes(code) ? book.review === 'reviewed' : !('review' in book)) &&
    web(book.domestic) &&
    web(book.international) &&
    review.digest === digest(reviewed) &&
    fixture.domestic.to === code &&
    fixture.international.to !== code &&
    [fixture.domestic, fixture.international].every(
      (c) =>
        iso.includes(c.to) &&
        web(c.reference) &&
        c.grams > 0 &&
        Number.isSafeInteger(c.minor) &&
        c.minor > 0,
    )
  )
}
// Validate *every* archived and announced document, not just today's selected
// fixture. A superseded book no longer has to be current; each origin still does.
const active = new Map()
const verified = []
for (const { code, base, chain, edition, timing } of snapshot(now)) {
  if (timing.kind !== 'current') {
    withheld.push(code + ':' + timing.reason)
    continue
  }
  if (
    ![base, ...chain].every((record) => audited(code, record)) ||
    chain.some(({ book, review }) => tariffWindow(book, review, now).reason === 'review-in-future')
  ) {
    withheld.push(code + ':invalid-audit')
    continue
  }
  active.set(code, edition)
  verified.push(code)
}
const eligible =
  digest(read('availability.json')) === audit.availabilityDigest &&
  verified.length === Object.keys(tables).length &&
  iso.length >= 249 &&
  covered.length === iso.length &&
  digest(directory) === audit.directoryDigest &&
  verified.length >= 30
const tests = spawnSync(
  process.execPath,
  [
    'node_modules/vitest/vitest.mjs',
    'run',
    'tests/coverage.test.ts',
    'tests/tariff-window.test.ts',
    'tests/rollover.test.ts',
    '--reporter=verbose',
  ],
  { encoding: 'utf8', env: { ...process.env, VERIFY_RELEASE: 'yes', VERIFY_AT: now.toISOString() } },
)
const success = eligible && tests.status === 0
console.log(
  'Sourced postal areas: ' +
    covered.length +
    '/' +
    iso.length +
    ' · Audited tariff sets: ' +
    verified.length +
    ' (minimum 30)',
)
const sampleCount = success ? verified.filter((code) => members.has(code)).length : 'unconfirmed'
console.log(
  'UN origin candidates (repository samples only, not deployed or independently certified): ' +
    sampleCount,
)
console.log(
  'Supported boundaries: ' +
    verified.filter((code) => active.get(code).book.validFrom).length +
    ' validFrom; ' +
    verified.filter((code) => active.get(code).book.expiry).length +
    ' expiry (not necessarily official). Time evidence: ' +
    verified.filter((code) => !active.get(code).review.period?.effectiveFrom).length +
    ' without a separately evidenced start; ' +
    verified.filter((code) => !active.get(code).review.period?.effectiveThrough).length +
    ' without a separately evidenced official end. Excluded: ' +
    (withheld.join(', ') || 'none'),
)
const matrix = tests.stdout?.match(/Route matrix: [^\r\n]+/)
if (matrix) console.log(matrix[0])
if (success) {
  for (const entry of tests.stdout?.matchAll(/^Product coverage: (\S+) · ([A-Z,]*)$/gm) ?? []) {
    const codes = entry[2] ? entry[2].split(',') : []
    const valid = [...new Set(codes)].filter((code) => active.has(code))
    console.log(
      'Product coverage: ' +
        entry[1] +
        ' · ' +
        valid.filter((code) => members.has(code)).length +
        ' UN origins / ' +
        valid.length +
        ' postal areas',
    )
  }
  console.log(
    'Product coverage counts returned quotes, not live acceptance; reference tariffs are excluded.',
  )
}
console.log('Current domestic & international samples: ' + (tests.status === 0 ? 'passed' : 'failed'))
if (!success) {
  console.log('Publication blocked. Inspect the directory, current rates and review records.')
  if (tests.status !== 0) console.error(tests.stdout, tests.stderr)
  if (!report) process.exitCode = 1
}
