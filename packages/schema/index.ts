import { z } from 'zod'

const money = z.number().int().positive()
const region = z.string().regex(/^[A-Z]{2}$/)
const website = z.url({ protocol: /^https$/ })
const base = z.object({
  code: region,
  operator: z.string().min(1),
  currency: z.string().length(3),
  home: website,
  tracking: website,
  buy: website,
  checked: z.iso.date(),
  review: z.enum(['pending', 'reviewed', 'conflict']),
  domestic: website,
  international: website,
})
export const japan = base.extend({
  code: z.literal('JP'),
  registered: website,
  recorded: website,
  foreignRegistered: website,
  availability: website,
  zones: z.record(region, z.number().int().min(1).max(5)),
  air: region.array(),
  surface: region.array(),
  prices: money.array().length(7).array().length(5),
  weights: money.array().length(7),
  standardLimit: money,
  airCard: money,
  surfaceCard: money,
  seaPrices: money.array().length(7),
  foreignFee: money,
  letter: money,
  card: money,
  recordFee: money,
  simpleFee: money,
  registerFee: money,
})
export const germany = base.extend({
  code: z.literal('DE'),
  registered: website,
  foreignRegistered: website,
  weights: money.array().length(4),
  local: money.array().length(4),
  abroad: money.array().length(4),
  dropFee: money,
  registerFee: money,
  foreignFee: money,
  expiry: z.iso.date(),
})
export const britain = base.extend({
  code: z.literal('GB'),
  foreignTracked: website,
  first: money,
  second: money,
  signFee: money,
  standard: money,
  tracked: money,
  limit: money,
  trackedDestinations: region.array(),
})
