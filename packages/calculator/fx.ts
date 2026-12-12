import { majorAmount } from './money'
import snapshot from '../postal-data/fx.json'
export type Rates = Record<string, { date: string; rate: number }>
export const initialRates: Rates = {
  ...snapshot,
  EUR: { rate: 1, date: '9999-12-31' },
}
export const currencies = Object.keys(initialRates).sort()
export function exchange(
  from: string,
  to: string,
  amount: number,
  locale: string,
  values: Rates = initialRates,
) {
  if (from === to || !Object.hasOwn(values, from) || !Object.hasOwn(values, to)) return
  const date = [values[from].date, values[to].date].sort()[0]
  const n = majorAmount(amount, from)
  const value = (n / values[from].rate) * values[to].rate
  return {
    date,
    display: new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: to,
      currencyDisplay: 'code',
    }).format(value),
  }
}
