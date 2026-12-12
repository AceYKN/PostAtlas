import data from '../postal-data/CN-reference.json'
import { chinaReference } from '../schema'
import type { Kind } from './index'

const book = chinaReference.parse(data)
const { firstGrams, stepGrams, calculationCeiling } = book.letter
const { surface, sal } = book

// Rate-table facts, not services: these cannot be used as a Row in quote(),
// filtered for tracking, ranked by price, or counted as an available route.
type ReferenceLine = {
  service: 'sea' | 'sal' | 'seaCard' | 'salCard'
  minor: number | null
  formula?: { first: number; step: number }
}

export function chinaTariff(to: string, kind: Kind, grams: number | null, day: string) {
  // Do not infer historic validity from the tariff's publication date.
  if (['CN', 'HK', 'MO', 'TW'].includes(to) || day < book.checked || day > book.recheck) return
  const items: ReferenceLine[] = []
  if (kind === 'card') {
    items.push({ service: 'seaCard', minor: surface.card })
    if (sal.card.to.includes(to)) items.push({ service: 'salCard', minor: sal.card.price })
  } else {
    if (grams !== null && (!Number.isFinite(grams) || grams <= 0 || grams > calculationCeiling)) return
    function add(service: 'sea' | 'sal', { first, step }: typeof surface.standard) {
      // An empty weight shows the published formula, never a one-gram total.
      const count = grams === null ? null : Math.max(0, Math.ceil((grams - firstGrams) / stepGrams))
      items.push({
        service,
        minor: count === null ? null : first + count * step,
        formula: { first, step },
      })
    }
    add('sea', surface.reduced.to.includes(to) ? surface.reduced : surface.standard)
    const zone = sal.letters.find((group) => group.to.includes(to))
    if (zone) add('sal', zone)
  }
  return {
    source: book.source,
    published: book.published,
    checked: book.checked,
    acceptance: book.acceptance,
    firstGrams,
    stepGrams,
    items,
  }
}
