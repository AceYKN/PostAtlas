// Operational mail guides have a different completeness bar from live tariffs.
// This is a structural publication gate: original evidence is reviewed by people
// or research runs before entries are included. It cannot infer source authority.
import { readFileSync } from 'node:fs'
import { z } from 'zod'
import { read, members } from './tariffSnapshot.mjs'
import { verified as cn, actions as ca, references as cr } from '../packages/ui/ChinaGuide/sources.ts'
import { verified as jp, actions as ja, references as jr } from '../packages/ui/JapanGuide/sources.ts'

const areas = read('areas.json')

const text = z.string().trim().min(1)
const locale = text.refine((value) => {
  try {
    return !!Intl.getCanonicalLocales(value)[0]
  } catch {
    return false
  }
}, 'Invalid language tag')
const link = z.url({ protocol: /^https$/ }).refine((value) => {
  const u = new URL(value)
  return !u.port && !u.username && !u.password && /\.[a-z]+$/.test(u.hostname)
}, 'Public HTTPS URL required')
function documentKey(url) {
  const u = new URL(url)
  u.hash = ''
  return u.href
}
const knownCommunity =
  /(^|\.)(reddit\.com|redd\.it|wordpress\.com|blogspot\.com|community\.postcrossing\.com|tripadvisor\.com|facebook\.com|medium\.com|wikipedia\.org|youtube\.com|bssnews\.net)$/
const official = link.refine(
  (url) => !knownCommunity.test(new URL(url).hostname),
  'Move experience reports out of official links',
)
const core = {
  language: text,
  stamp: text.min(15),
  mail: text.min(15),
  meaning: text,
  tips: text.optional(),
}
const entry = z.strictObject({
  ...core,
  code: z
    .string()
    .length(2)
    .refine((code) => Object.hasOwn(areas, code), 'Use a known ISO postal area'),
  checked: z.iso.date(),
  review: z.literal('reviewed'),
  operator: text,
  lang: locale,
  phrase: text,
  en: z.strictObject(core),
  phrases: z
    .array(
      z.strictObject({
        lang: locale.optional(),
        phrase: text,
        meaning: text,
        enMeaning: text.optional(),
      }),
    )
    .optional(),
  sources: z.array(z.strictObject({ label: text, url: official })).min(2),
  anecdote: z.strictObject({ text, url: link, enText: text.optional() }).optional(),
})
const procedures = z
  .array(entry)
  .parse(JSON.parse(readFileSync(new URL('../packages/ui/guide-data.json', import.meta.url), 'utf8')))
const countries = new Set()
const unCountries = new Set()
const documents = new Set()
function record(code, sources, experience) {
  if (countries.has(code)) throw Error('Duplicate guide: ' + code)
  countries.add(code)
  if (members.has(code)) unCountries.add(code)
  const urls = new Set(sources.map((source) => documentKey(official.parse(source.url))))
  if (urls.size < 2) throw Error('Two distinct official documents required for ' + code)
  for (const doc of urls) documents.add(doc)
  if (experience && urls.has(documentKey(experience.url)))
    throw Error('Experience used as official evidence for ' + code)
}
for (const [meta, actions, refs] of [
  [cn, ca, cr],
  [jp, ja, jr],
]) {
  if (meta.review !== 'reviewed' || !members.has(meta.origin))
    throw Error('Missing reviewed starter guide')
  record(meta.origin, [...Object.values(actions), ...Object.values(refs)])
}
const wording = new Set()
for (const guide of procedures) {
  record(guide.code, guide.sources, guide.anecdote)
  const signature = guide.stamp + '\n' + guide.mail
  if (wording.has(signature) || guide.stamp === guide.mail)
    throw Error('Check duplicated procedure: ' + guide.code)
  wording.add(signature)
}
const flag = process.argv.indexOf('--minimum')
const minimum = flag === -1 ? 0 : Number(process.argv[flag + 1])
if (!Number.isSafeInteger(minimum) || minimum < 0 || unCountries.size < minimum)
  throw Error('Guide target unmet or invalid: ' + unCountries.size + ' / ' + minimum)
console.log(
  'First-mail guides (not tariff coverage): ' +
    unCountries.size +
    ' UN countries / ' +
    countries.size +
    ' postal areas, ' +
    documents.size +
    ' official URLs, ' +
    procedures.filter((g) => g.anecdote).length +
    ' separately labeled sender accounts',
)

// A detailed walkthrough deepens a reviewed origin, never adds a tariff or guide.
const step = z
  .strictObject({
    zh: text,
    en: text,
    local: text.optional(),
    lang: locale.optional(),
  })
  .refine((s) => !!s.local === !!s.lang, 'Local speech requires text and language together')
const section = z.strictObject({
  id: z.string().regex(/^[a-z][a-z0-9-]*$/),
  title: text,
  enTitle: text,
  steps: z.array(step).min(1),
  sources: z.array(z.strictObject({ label: text, url: official })).min(1),
})
const detailed = z
  .array(
    z.strictObject({
      code: text.refine((code) => countries.has(code), 'Detailed guide requires a reviewed origin'),
      checked: z.iso.date(),
      review: z.literal('reviewed'),
      sections: z.array(section).min(1),
    }),
  )
  .parse(
    JSON.parse(readFileSync(new URL('../packages/ui/detailed-guides.json', import.meta.url), 'utf8')),
  )
const origins = new Set()
const pages = new Set()
let parts = 0,
  steps = 0
for (const guide of detailed) {
  if (origins.has(guide.code)) throw Error('Duplicate detailed origin: ' + guide.code)
  origins.add(guide.code)
  const ids = new Set()
  for (const part of guide.sections) {
    const name = guide.code + '/' + part.id
    if (ids.has(part.id)) throw Error('Duplicate section: ' + name)
    ids.add(part.id)
    const urls = new Set(part.sources.map((s) => s.url))
    if (urls.size !== part.sources.length) throw Error('Repeated section source: ' + name)
    for (const doc of urls) pages.add(documentKey(doc))
    parts++
    steps += part.steps.length
  }
}
console.log(
  'International walkthroughs: ' +
    origins.size +
    ' origins, ' +
    parts +
    ' topics, ' +
    steps +
    ' steps, ' +
    pages.size +
    ' official URLs',
)
