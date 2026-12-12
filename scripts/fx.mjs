import { readFile, writeFile } from 'node:fs/promises'
const accepted =
  'USD CAD CNY TWD HKD JPY KRW GBP AUD NZD SGD CHF SEK CZK ISK NOK DKK PLN INR BRL PHP THB MYR VND IDR AED HUF ILS MXN ZAR'.split(
    ' ',
  )
const raw = process.argv[2]
  ? JSON.parse(await readFile(process.argv[2], 'utf8'))
  : await fetch('https://api.frankfurter.dev/v2/rates', { signal: AbortSignal.timeout(15000) }).then(
      (response) => response.json(),
    )
const output = {}
for (const { quote, date, rate, base } of raw) {
  if (
    base === 'EUR' &&
    accepted.includes(quote) &&
    Number.isFinite(rate) &&
    rate > 0 &&
    /^\d{4}-\d{2}-\d{2}$/.test(date)
  )
    output[quote] = { date, rate }
}
if (!['USD', 'CNY', 'TWD', 'EUR', 'JPY', 'GBP', 'HKD'].every((k) => k === 'EUR' || output[k]))
  throw new Error('Incomplete exchange rate file')
await writeFile('packages/postal-data/fx.json', JSON.stringify(output, null, 2) + '\n')
