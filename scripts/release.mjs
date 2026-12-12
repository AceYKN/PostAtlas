import { readFileSync, readdirSync } from 'node:fs'
const dir = new URL('../packages/postal-data/', import.meta.url)
const read = (file) => JSON.parse(readFileSync(new URL(file, dir), 'utf8'))
const areas = Object.keys(read('areas.json'))
const operators = readdirSync(dir)
  .filter((f) => /^[A-Z]{2}\.json$/.test(f))
  .map(read)
const reviewed = operators.filter(
  (o) =>
    o.review === 'reviewed' && areas.includes(o.code) && o.home?.startsWith('https://') && o.operator,
)
const coverage = new Set(reviewed.map((o) => o.code))
const verified = new Set(
  reviewed
    .filter(
      (o) =>
        o.domestic &&
        o.international &&
        o.checks?.domestic &&
        o.checks?.international &&
        o.checks?.reviewer &&
        o.checked &&
        (!o.expiry || o.expiry >= new Date().toISOString().slice(0, 10)),
    )
    .map((o) => o.code),
)
const ok = areas.length >= 249 && areas.every((a) => coverage.has(a)) && verified.size >= 30
console.log(
  'Reviewed directory entries: ' +
    coverage.size +
    '/' +
    areas.length +
    ' | Reviewed pricing origins: ' +
    verified.size +
    '/30',
)
if (!ok) {
  console.log('Preview only: publication blocked until the directory and tariff reviews are complete.')
  if (!process.argv.includes('--report')) process.exitCode = 1
}
