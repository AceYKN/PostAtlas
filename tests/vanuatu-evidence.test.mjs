import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const evidence = read('../docs/tariff-evidence/vanuatu-2026-12-20.json')
const bandAt = (destination, grams) =>
  evidence.verifiedPilotZones
    .find((zone) => zone.destinations.includes(destination))
    ?.bands.find(([lo, hi]) => lo <= grams && grams <= hi)?.[2]

test('Vanuatu dated transcription boundaries, not live calculator fixtures', () => {
  assert.equal(evidence.period.effectiveFrom, '2024-10-10')
  assert.deepEqual([20, 50, 51, 100, 101, 250, 251, 500, 501].map((w) => bandAt('AU', w)),
    [300, 300, 410, 410, 550, 550, 920, 920, undefined])
  assert.deepEqual([50, 51, 500, 501].map((w) => bandAt('US', w)),
    [350, 490, 1500, undefined])
  assert.deepEqual([20, 21, 50, 51, 500, 501].map((w) => bandAt('JP', w)),
    [undefined, 510, 510, 700, 2300, undefined])
  assert.deepEqual([20, 21, 50, 51, 500, 501].map((w) => bandAt('CA', w)),
    [undefined, 580, 580, 800, 2200, undefined])
  assert.equal(bandAt('DE', 100), undefined)
  assert.equal(bandAt('VU', 100), undefined)
})

test('Vanuatu guide does not count as a priced origin without domestic fixtures', () => {
  const guide = read('../packages/ui/guide-data.json').filter((entry) => entry.code === 'VU')
  assert.equal(guide.length, 1)
  assert.equal(guide[0].lang, 'en')
  assert.equal(new Set(guide[0].sources.map((src) => src.url)).size, 4)
  assert.equal(Object.hasOwn(read('../packages/postal-data/samples.json'), 'VU'), false)
})
