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
  airEnvelope: z.object({
    checked: z.iso.date(),
    nonstandard50: money.array().length(5),
    greeting: website,
  }),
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
export const postalSuspensions = z.array(
  z
    .object({
      to: region,
      since: z.union([z.iso.date(), z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)]),
      resumed: z.iso.date().optional(),
    })
    .refine(({ since, resumed }) => !resumed || resumed > since, 'Invalid suspension interval'),
)
export const royalMailSuspensions = postalSuspensions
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
export const rateBook = base
  .omit({ home: true, tracking: true, buy: true, review: true })
  .extend({
    zone: z.string().min(3),
    validFrom: z.iso.date().optional(),
    expiry: z.iso.date().optional(),
    rules: z
      .array(
        z
          .object({
            to: z.string().min(2),
            name: z.string().min(1),
            kind: z.literal('printed').optional(),
            service: z.enum([
              'air',
              'sea',
              'plain',
              'registered',
              'tracked',
              'economy',
              'priority',
              'first',
              'second',
              'localLetter',
              'otherLetter',
              'localLetterReg',
              'otherLetterReg',
              'localPrinted',
              'otherPrinted',
              'localPrintedReg',
              'otherPrintedReg',
            ]),
            method: z.enum(['box', 'desk', 'branch', 'label']),
            format: z.string().optional(),
            bands: z
              .array(z.tuple([z.number().positive(), money]))
              .min(1)
              .refine(
                (b) => b.every(([g], i) => i === 0 || g > b[i - 1][0]),
                'Weight limits must increase',
              ),
            // A truncated evidence range is not an operator weight restriction.
            afterLastBand: z.literal('unpriced').optional(),
            airPer10: money.optional(),
            card: money.optional(),
            cardSource: website.optional(),
            cardService: z.enum(['plain', 'air', 'sea']).optional(),
            cardMaxGrams: z.number().positive().optional(),
            cardFormat: z.string().min(1).optional(),
            source: website.optional(),
            extraSource: website.optional(),
            extra: money.optional(),
            vatBps: z.number().int().positive().max(10000).optional(),
            step: z.tuple([money, money, money]).optional(),
          })
          .strict()
          .refine(
            (r) =>
              r.kind === 'printed'
                ? r.to === 'domestic' && r.service.includes('Printed') && !r.card && !r.airPer10
                : !r.service.includes('Printed'),
            'Printed matter is a separate domestic product',
          )
          .refine(
            (r) =>
              r.card !== undefined ||
              (!r.cardSource && !r.cardService && !r.cardMaxGrams && !r.cardFormat),
            'Postcard details require a postcard price',
          )
          .refine(
            (r) =>
              r.vatBps === undefined ||
              (r.extraSource &&
                !r.extra &&
                !r.step &&
                !r.airPer10 &&
                !r.card &&
                r.bands.every(([, minor]) => {
                  const product = minor * r.vatBps!
                  return Number.isSafeInteger(product) && product % 10000 === 0
                })),
            'VAT requires a source and exact minor-unit letter bands without other surcharges',
          ),
      )
      .min(2),
  })
  .strict()

const letterStep = z.object({ first: money, step: money }).strict()
const destinations = z
  .string()
  .regex(/^[A-Z]{2}( [A-Z]{2})*$/)
  .transform((s) => s.split(' '))
const zoneStep = letterStep.extend({ to: destinations })
export const chinaReference = z.strictObject({
  source: website,
  published: z.iso.date(),
  validFrom: z.null(),
  expiry: z.null(),
  checked: z.iso.date(),
  recheck: z.iso.date(),
  acceptance: z.literal('unverified'),
  letter: z.strictObject({
    firstGrams: money,
    stepGrams: money,
    calculationCeiling: money,
    ceilingSource: website,
  }),
  air: z.strictObject({ letters: zoneStep.array().length(4), card: money }),
  sal: z.strictObject({
    letters: zoneStep.array().length(4),
    card: z.strictObject({ to: destinations, price: money }),
  }),
  surface: z.strictObject({ standard: letterStep, reduced: zoneStep, card: money }),
})

// The legacy ledger can have observation-only books. Successors must cite an
// announced local start and carry separate domestic and international controls.
const revisionSample = z.strictObject({
  to: region,
  service: z.string().min(1),
  grams: z.number().positive(),
  minor: money,
  reference: website,
})
export const standardRevisions = z
  .array(
    z.strictObject({
      book: rateBook,
      fixture: z.strictObject({
        currency: z.string().length(3),
        domestic: revisionSample,
        international: revisionSample,
      }),
      review: z.strictObject({
        digest: z.string().regex(/^[0-9a-f]{64}$/),
        date: z.iso.date(),
        recheck: z.iso.date(),
        period: z.strictObject({
          observedAt: z.iso.datetime(),
          source: website,
          locator: z.string().trim().min(1),
          effectiveFrom: z.iso.date(),
          effectiveThrough: z.iso.date().optional(),
        }),
      }),
    }),
  )
  .min(1)

const mmRange = z.tuple([money, money]).refine(([min, max]) => min <= max)
const formatList = z
  .array(
    z.strictObject({
      name: z.string().min(1),
      grams: money,
      minor: money,
      length: mmRange,
      width: mmRange,
      thickness: money,
      ratio: z.boolean(),
    }),
  )
  .min(1)
  .refine((items) =>
    items.every(
      (item, i) => i === 0 || (items[i - 1].grams < item.grams && items[i - 1].minor <= item.minor),
    ),
  )
const germanEdition = base
  .extend({
    code: z.literal('DE'),
    zone: z.literal('Europe/Berlin'),
    validFrom: z.iso.date(),
    approval: website,
    localFormats: formatList,
    foreignFormats: formatList,
    localCard: money,
    foreignCard: money,
    dropFee: money,
    registerFee: money,
    foreignFee: money,
  })
  .strict()
export const germanyRevisions = z.array(standardRevisions.element.extend({ book: germanEdition })).min(1)
export function revisionSchema(code: string) {
  return code === 'DE' ? germanyRevisions : standardRevisions
}
