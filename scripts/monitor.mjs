// Only the scheduled main-branch workflow reads remote sources. No tariff can be
// modified through this script. Keep content hashes, not copies of operator pages.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, existsSync, appendFileSync } from 'node:fs'
const read = (name) => JSON.parse(readFileSync(name, 'utf8'))
const prior = existsSync('previous/report.json') ? read('previous/report.json') : {}
const dir = 'packages/postal-data/'
const links = new Set()
function collect(input) {
  if (typeof input === 'string' && input.startsWith('https://')) {
    const url = new URL(input)
    url.hash = ''
    if (!url.port && !url.username && !url.password && /\.[a-z]+$/.test(url.hostname))
      links.add(url.href)
  } else if (input && typeof input === 'object') Object.values(input).forEach(collect)
}
for (const file of [
  'directory',
  'availability',
  'JP',
  'DE',
  'GB',
  'tariffs',
  'CN-reference',
  'CN-guide',
])
  collect(read(dir + file + '.json'))
// Rotate a bounded slice of official procedural sources per scheduled run.
// Never promote anecdotes into the official change monitor or fetch personal data.
const guidePages = new Set()
const guides = read('packages/ui/guide-data.json')
const chapters = read('packages/ui/detailed-guides.json')
  .filter((g) => g.review === 'reviewed')
  .flatMap((g) => g.sections)
for (const guide of [...guides, ...chapters])
  for (const { url } of guide.sources) {
    const page = new URL(url)
    page.hash = ''
    guidePages.add(page.href)
  }
const batch = Math.max(1, Math.ceil(guidePages.size / 35))
const week = Math.floor(Date.now() / (7 * 86400000))
const slot = (week * 2 + Number(new Date().getUTCDay() === 2)) % batch
const selected = [...guidePages].sort().filter((_, i) => i % batch === slot)
collect(selected)
const revisions = read(dir + 'revisions.json')
collect(revisions)
const audit = read(dir + 'audit.json')
const soon = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
const due = Object.keys(audit.origins).filter((code) => audit.origins[code].recheck <= soon)
for (const [code, versions] of Object.entries(revisions))
  for (const { review } of versions)
    if (review.recheck <= soon) due.push(code + '@' + review.period.effectiveFrom)
if (read(dir + 'CN-reference.json').recheck <= soon) due.push('CN-reference')
const report = {}
// Keep the previous hash for pages not in this run's slice.
for (const url of guidePages) {
  if (!links.has(url) && prior[url]) report[url] = { ...prior[url], status: 'deferred' }
}
const pending = Array.from(links)
async function scan() {
  while (pending.length) {
    const url = pending.shift()
    const last = prior[url]?.digest
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(15000),
        headers: { 'User-Agent': 'PostAtlas/1.0 (+https://github.com/AceYKN/PostAtlas)' },
      })
      if (!response.ok) throw new Error('HTTP ' + response.status)
      let size = 0
      const hash = createHash('sha256')
      for await (const bytes of response.body) {
        size += bytes.length
        if (size > 24 * 1024 * 1024) throw new Error('Size limit')
        hash.update(bytes)
      }
      if (!size) throw new Error('Empty')
      const digest = hash.digest('hex')
      report[url] = { digest, status: !last ? 'new' : last === digest ? 'same' : 'changed' }
    } catch (error) {
      report[url] = { digest: last, status: 'unreachable', reason: error.message }
    }
  }
}
await Promise.all(Array.from({ length: 4 }, scan))
const summary = [
  '## Postal sources',
  'Official guide documents: ' + selected.length + '/' + guidePages.size + ' selected this run.',
  'Review within seven days: ' + (due.join(', ') || 'none'),
  'Checked ' + links.size + ' documents. Changes require review.',
]
for (const status of ['changed', 'unreachable', 'new']) {
  const list = Object.keys(report)
    .filter((k) => report[k].status === status)
    .sort()
  summary.push('### ' + status + ' (' + list.length + ')', ...list.map((u) => '- ' + u))
}
writeFileSync('report.json', JSON.stringify(report, null, 2))
if (process.env.GITHUB_STEP_SUMMARY)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary.join('\n') + '\n')
else console.log(summary.join('\n'))
