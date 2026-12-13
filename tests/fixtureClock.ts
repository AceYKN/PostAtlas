import { quote as liveQuote, type Kind } from '../packages/calculator'

// The replay day is 13 December at every origin in this snapshot. A fixture
// is not a forecast for an origin still on the 12th or a live release check.
export const snapshotClock = new Date('2026-12-13T10:00:00Z')
export function fixtureQuote(from: string, to: string, kind: Kind, grams: number, day?: string) {
  return day === undefined
    ? liveQuote(from, to, kind, grams)
    : liveQuote(from, to, kind, grams, day, snapshotClock)
}
