// The catalogue and the priced services have different inclusion rules. Read the
// same files shipped to browsers and replay independently recorded price cases.
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import isoCountries from 'i18n-iso-countries'
import { tariffWindow } from '../packages/calculator/tariffWindow.ts'
const dir = new URL('../packages/postal-data/', import.meta.url)
const read = (file) => JSON.parse(readFileSync(new URL(file, dir), 'utf8'))
const digest = (data) => createHash('sha256').update(JSON.stringify(data)).digest('hex')
const iso = Object.keys(isoCountries.getAlpha2Codes()).filter((k) => k !== 'XK')
const directory = read('directory.json')
const samples = read('samples.json')
const audit = read('audit.json')
const report = process.argv.includes('--report')
const now = new Date()
// Progress scope only, never destination/service eligibility. Refresh with UN changes:
// https://ask.un.org/faq/14345 · https://www.un.org/en/about-us/member-states
const members = new Set(
  'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TZ UA UG US UY UZ VC VE VN VU WS YE ZA ZM ZW'.split(
    ' ',
  ),
)
if (members.size !== 193 || [...members].some((code) => !iso.includes(code)))
  throw new Error('Review the UN membership snapshot against ISO country codes')
const withheld = []
const web = (url) => typeof url === 'string' && url.startsWith('https://')
const tables = read('tariffs.json')
const dedicated = ['JP', 'DE', 'GB']
for (const code of dedicated) tables[code] = read(code + '.json')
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
const verified = Object.keys(tables).filter((code) => {
  const book = tables[code],
    fixture = samples[code],
    review = audit.origins[code]
  const window = tariffWindow(book, review, now)
  if (window.kind !== 'current') {
    withheld.push(code + ':' + window.reason)
    return false
  }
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
})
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
    '--reporter=verbose',
  ],
  { encoding: 'utf8', env: { ...process.env, VERIFY_RELEASE: 'yes' } },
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
    verified.filter((code) => tables[code].validFrom).length +
    ' validFrom; ' +
    verified.filter((code) => tables[code].expiry).length +
    ' expiry (not necessarily official). Time evidence: ' +
    verified.filter((code) => !audit.origins[code].period?.effectiveFrom).length +
    ' without a separately evidenced start; ' +
    verified.filter((code) => !audit.origins[code].period?.effectiveThrough).length +
    ' without a separately evidenced official end. Excluded: ' +
    (withheld.join(', ') || 'none'),
)
const matrix = tests.stdout?.match(/Route matrix: [^\r\n]+/)
if (matrix) console.log(matrix[0])
console.log('Current domestic & international samples: ' + (tests.status === 0 ? 'passed' : 'failed'))
if (!success) {
  console.log('Publication blocked. Inspect the directory, current rates and review records.')
  if (tests.status !== 0) console.error(tests.stdout, tests.stderr)
  if (!report) process.exitCode = 1
}
