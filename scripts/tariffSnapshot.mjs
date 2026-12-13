// No network, clock override or release side effects. Project the same catalogue
// as the browser without bundling carrier-specific calculator code in Node.
import { readFileSync } from 'node:fs'
import { selectRevision } from '../packages/calculator/tariffWindow.ts'
const dir = new URL('../packages/postal-data/', import.meta.url)
export const read = (file) => JSON.parse(readFileSync(new URL(file, dir), 'utf8'))
// Progress scope only, never destination/service eligibility. Refresh with UN changes:
// https://ask.un.org/faq/14345 · https://www.un.org/en/about-us/member-states
export const members = new Set(
  'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TZ UA UG US UY UZ VC VE VN VU WS YE ZA ZM ZW'.split(
    ' ',
  ),
)
export const tables = read('tariffs.json')
export const dedicated = ['JP', 'DE', 'GB']
for (const code of dedicated) tables[code] = read(code + '.json')
export const audit = read('audit.json')
const samples = read('samples.json')
export const revisions = read('revisions.json')
export function snapshot(now) {
  return Object.entries(tables).map(([code, book]) => {
    const base = { book, review: audit.origins[code], fixture: samples[code] }
    const chain = Object.hasOwn(revisions, code) ? revisions[code] : []
    return { code, base, chain, ...selectRevision(base, chain, now) }
  })
}
