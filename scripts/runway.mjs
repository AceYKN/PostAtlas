// Temporal eligibility only. Projection is separate from release:check so that
// CI cannot accept a simulated clock or count future versions as current origins.
import { members, snapshot } from './tariffSnapshot.mjs'
const args = process.argv.slice(2)
if (!args.length) args.push(new Date().toISOString())
console.log('Posting windows only · not price tests, service availability or publication')
for (const value of args) {
  const at = new Date(value)
  if (
    !/^[1-9]\d{3}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?Z$/.test(value) ||
    !Number.isFinite(+at) ||
    at.toISOString().slice(0, 10) !== value.slice(0, 10)
  )
    throw new Error('Expected a UTC instant, e.g. 2027-01-01T06:00:00Z')
  const rows = snapshot(at)
  const active = rows.filter(({ timing }) => timing.kind === 'current')
  const replacements = active
    .filter(({ edition, base }) => edition !== base)
    .map(({ code, edition }) => code + '@' + edition.review.period.effectiveFrom)
  console.log(
    at.toISOString() +
      ' · ' +
      active.filter(({ code }) => members.has(code)).length +
      ' UN origins / ' +
      active.length +
      ' postal areas · ' +
      (rows.length - active.length) +
      ' withheld',
  )
  if (replacements.length) console.log('  Successors: ' + replacements.sort().join(', '))
  const causes = new Map()
  for (const { code, timing } of rows) {
    if (timing.kind === 'current') continue
    if (!causes.has(timing.reason)) causes.set(timing.reason, [])
    causes.get(timing.reason).push(code)
  }
  for (const [why, codes] of causes)
    console.log('  ' + why + ' (' + codes.length + '): ' + codes.sort().join(', '))
}
