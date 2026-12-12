// The catalogue and the priced services have different inclusion rules. Read the
// same files shipped to browsers and replay independently recorded price cases.
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import isoCountries from 'i18n-iso-countries'
const dir = new URL('../packages/postal-data/', import.meta.url)
const read = (file) => JSON.parse(readFileSync(new URL(file, dir), 'utf8'))
const digest = (data) => createHash('sha256').update(JSON.stringify(data)).digest('hex')
const iso = Object.keys(isoCountries.getAlpha2Codes()).filter((k) => k !== 'XK')
const directory = read('directory.json')
const samples = read('samples.json')
const audit = read('audit.json')
const report = process.argv.includes('--report')
const now = new Date().toISOString().slice(0, 10)
const live = (day) => typeof day === 'string' && day >= now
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
  return (
    iso.includes(code) &&
    book.code === code &&
    fixture &&
    book.currency === fixture.currency &&
    (dedicated.includes(code) ? book.review === 'reviewed' : !('review' in book)) &&
    web(book.domestic) &&
    web(book.international) &&
    book.checked === review?.date &&
    live(review?.recheck) &&
    (!book.expiry || live(book.expiry)) &&
    review?.digest === digest([book, fixture]) &&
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
  ['node_modules/vitest/vitest.mjs', 'run', 'tests/coverage.test.ts', '--reporter=verbose'],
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
const matrix = tests.stdout?.match(/Route matrix: [^\r\n]+/)
if (matrix) console.log(matrix[0])
console.log('Current domestic & international samples: ' + (tests.status === 0 ? 'passed' : 'failed'))
if (!success) {
  console.log('Publication blocked. Inspect the directory, current rates and review records.')
  if (tests.status !== 0) console.error(tests.stdout, tests.stderr)
  if (!report) process.exitCode = 1
}
