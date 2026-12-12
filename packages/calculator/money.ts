// Tariffs store integer minor units. Preserve existing table scales; Intl's display
// precision is a separate concern (for example, TWD displays whole units).
export function majorAmount(minor: number, currency: string) {
  if (['JPY', 'ISK', 'KRW'].includes(currency)) return minor
  if (['BHD', 'JOD', 'KWD', 'OMR'].includes(currency)) return minor / 1000
  return minor / 100
}

export function tariffAmount(value: number, currency: string, lang: string) {
  return new Intl.NumberFormat(lang, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    ...(currency === 'TWD' ? { maximumFractionDigits: 0, minimumFractionDigits: 0 } : {}),
  }).format(majorAmount(value, currency))
}
