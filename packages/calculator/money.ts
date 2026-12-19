// Tariffs store integer minor units. Preserve existing table scales; Intl's display
// precision is a separate concern (for example, TWD displays whole units).
export function minorFactor(currency: string) {
  if (['JPY', 'ISK', 'KRW', 'KMF'].includes(currency)) return 1
  if (['BHD', 'JOD', 'KWD', 'OMR'].includes(currency)) return 1000
  return 100
}

export function majorAmount(minor: number, currency: string) {
  return minor / minorFactor(currency)
}

export function toMinor(major: number, currency: string) {
  return Math.round(major * minorFactor(currency))
}

export function tariffAmount(value: number, currency: string, lang: string) {
  return new Intl.NumberFormat(lang, {
    style: 'currency',
    currency,
    // Name the Namibian dollar explicitly rather than displaying the same '$' as USD.
    currencyDisplay: currency === 'NAD' ? 'code' : 'narrowSymbol',
    ...(currency === 'TWD' ? { maximumFractionDigits: 0, minimumFractionDigits: 0 } : {}),
  }).format(majorAmount(value, currency))
}
