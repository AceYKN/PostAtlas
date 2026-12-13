import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import revisions from '../packages/postal-data/revisions.json'
import current from '../packages/postal-data/tariffs.json'
import evidence from '../docs/tariff-evidence/be-se-2027-01-01.json'
import directory from '../packages/postal-data/directory.json'
import { rateBook } from '../packages/schema'
import { standardQuote, limits } from '../packages/calculator/standard'
import { tariffWindow } from '../packages/calculator/tariffWindow'

type Origin = 'BE' | 'SE'
const { BE, SE } = evidence.origins
const get = (code: Origin) => revisions[code].find((r) => r.book.validFrom === '2027-01-01')!
const books = { BE: rateBook.parse(get('BE').book), SE: rateBook.parse(get('SE').book) }
const letter = (from: Origin, to: string, g: number) => standardQuote(books[from], to, 'letter', g)
const prices = (from: Origin, to: string, g: number) => letter(from, to, g).rows.map((r) => r.price)

describe('2027 posted retail rates: Belgium and Sweden', () => {
  for (const code of ['BE', 'SE'] as const) {
    it(
      code +
        ' binds the new evidence to the local effective day and separate domestic/foreign fixtures',
      () => {
        const { book, fixture, review } = get(code)
        expect(book.zone).toBe(current[code].zone)
        expect(book.currency).toBe(current[code].currency)
        expect(book.checked).toBe(review.date)
        expect(review.digest).toBe(
          createHash('sha256')
            .update(JSON.stringify([book, fixture, review.date, review.recheck, review.period]))
            .digest('hex'),
        )
        expect(tariffWindow(book, review, new Date('2026-12-31T22:59:59.999Z')).kind).toBe(
          'unavailable',
        )
        expect(
          tariffWindow(book, review, new Date('2026-12-31T22:59:59.999Z'), '2027-01-01').kind,
        ).toBe('scheduled')
        expect(tariffWindow(book, review, new Date('2026-12-31T23:00:00Z')).kind).toBe('current')
        expect(tariffWindow(book, review, new Date('2027-01-12T22:59:59.999Z')).kind).toBe(
          'current',
        )
        expect(tariffWindow(book, review, new Date('2027-01-12T23:00:00Z')).kind).toBe(
          'unavailable',
        )
        for (const [side, f] of [
          ['domestic', fixture.domestic],
          ['international', fixture.international],
        ] as const) {
          expect(f.to === code).toBe(side === 'domestic')
          expect(letter(code, f.to, f.grams).rows.find((r) => r.service === f.service)?.price).toBe(
            f.minor,
          )
        }
      },
    )
    it(code + ' keeps one price per service and explicit supported routes only', () => {
      const lookup = new Set<string>()
      for (const rule of books[code].rules) {
        const tokens = rule.to === 'domestic' ? [code] : rule.to.split(' ')
        for (const to of tokens) {
          expect(Object.hasOwn(directory.entries, to)).toBe(true)
          const record = directory.entries[to as keyof typeof directory.entries]
          expect(record.operator).toBeTruthy()
          expect('mode' in record && record.mode === 'special').toBe(false)
          expect(lookup.has(to + ':' + rule.service)).toBe(false)
          lookup.add(to + ':' + rule.service)
          for (const [max, price] of rule.bands) {
            const at = letter(code, to, max).rows.filter((r) => r.service === rule.service)
            expect(at.length).toBe(1)
            expect(at[0].limit).toBe(max)
            expect(at[0].price).toBe(price + (rule.extra ?? 0))
            expect(
              letter(code, to, max + 0.001).rows.some(
                (r) => r.service === rule.service && r.limit === max,
              ),
            ).toBe(false)
          }
        }
      }
      for (const to of ['ZZ', 'AQ', 'MF', 'RU', 'BY'])
        expect(letter(code, to, 10).error).toBe('unpriced')
    })
  }
  it('keeps the 2026 representative tariffs separate', () => {
    const old = (from: Origin, to: string) =>
      standardQuote(rateBook.parse(current[from]), to, 'letter', 50).rows.find(
        (r) => r.service === 'plain',
      )?.price
    expect([old('BE', 'BE'), old('BE', 'FR'), old('BE', 'JP')]).toEqual([163, 307, 329])
    expect([old('SE', 'SE'), old('SE', 'JP')]).toEqual([2200, 4400])
  })
  it('BE uses the domestic 2 kg band, not the 1 kg foreign cap, and adds registration to PRIOR once', () => {
    const d = BE.domestic
    expect(limits(books.BE, 'BE')).toEqual(d.grams)
    d.grams.forEach((max, i) => {
      for (const g of [max, (d.grams[i - 1] ?? 0) + 0.001]) {
        expect(prices('BE', 'BE', g)).toEqual([d.nonPrior[i], d.prior[i], d.registeredTotal[i]])
      }
    })
    expect(prices('BE', 'BE', 1001)).toEqual([885, 1365, 2173])
    expect(letter('BE', 'BE', 2001).error).toBe('unpriced')
  })
  it('BE assigns bpost Europe separately from the rest of the world and does not price ambiguous registered routes', () => {
    const f = BE.international
    for (const to of ['FR', 'GE', 'TR', 'JP', 'CN', 'US']) {
      const europe = ['FR', 'GE', 'TR'].includes(to)
      f.grams.forEach((max, i) => {
        const expected = europe
          ? [f.europe[i], f.europeRegisteredTotal[i]]
          : [f.world[i], f.worldRegisteredTotal[i]]
        for (const g of [max, (f.grams[i - 1] ?? 0) + 0.001])
          expect(prices('BE', to, g)).toEqual(expected)
      })
      expect(letter('BE', to, 1001).error).toBe('outside')
      expect(letter('BE', to, 50).rows[1]).toMatchObject({
        extra: 808,
        method: 'branch',
        service: 'registered',
      })
      expect(letter('BE', to, 50).rows.every((r) => r.format.includes('Documents'))).toBe(true)
      expect(standardQuote(books.BE, to, 'card', 0).error).toBe('unpriced')
    }
    for (const to of ['GB', 'SM']) expect(prices('BE', to, 50)).toEqual([336])
    expect(prices('BE', 'FR', 50)).toEqual([336, 1144])
    expect(prices('BE', 'US', 50)).toEqual([358, 1166])
  })
  it('SE keeps stamped, counter registered, web checkout and optional charges separate', () => {
    const { ordinary, foreignRegistered: reg } = SE
    for (const to of ['SE', 'DK', 'DE', 'JP', 'CN', 'US']) {
      const local = to === 'SE'
      ordinary.grams.forEach((max, i) => {
        const expected = local
          ? [ordinary.domestic[i]]
          : i < reg.grams.length
            ? [ordinary.international[i], reg.counterTotal[i]]
            : [ordinary.international[i]]
        for (const g of [max, (ordinary.grams[i - 1] ?? 0) + 0.001])
          expect(prices('SE', to, g)).toEqual(expected)
      })
      expect(letter('SE', to, 2000.001).error).toBe('outside')
      const cards = standardQuote(books.SE, to, 'card', 0).rows
      expect(cards.length).toBe(1)
      expect(cards[0]).toMatchObject({
        service: 'plain',
        price: local ? 2400 : 4800,
        method: 'box',
      })
      expect(cards[0].format).toContain('150 g/m²')
      expect(cards[0].format).toContain('≤ 50 g')
    }
    expect(prices('SE', 'DE', 250)).toEqual([12000, 30500])
    expect(prices('SE', 'DE', 1000)).toEqual([23000, 41500])
    expect(prices('SE', 'DE', 1001)).toEqual([27500])
    expect(letter('SE', 'DE', 50).rows[1]).toMatchObject({
      service: 'registered',
      method: 'desk',
      extra: 0,
      source: SE.sources.registered,
    })
  })
})
