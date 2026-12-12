import { useEffect, useState } from 'react'
import { initialRates, type Rates } from '../calculator/fx'

const key = 'postatlas-fx-v1'
function merge(rows: unknown, today: string, current: Rates = initialRates) {
  const result = { ...current }
  if (!Array.isArray(rows)) return result
  for (const item of rows) {
    if (!item || item.base !== 'EUR' || !Object.hasOwn(current, item.quote) || item.quote === 'EUR')
      continue
    const { quote, date, rate } = item
    if (
      typeof date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      date >= current[quote].date &&
      date <= today &&
      Number.isFinite(rate) &&
      rate > 0
    )
      result[quote] = { rate, date }
  }
  return result
}

// Only fetch when the reader has enabled conversion. No route or address leaves the page.
export function useRates(enabled: boolean) {
  const [rates, setRates] = useState(initialRates)
  useEffect(() => {
    if (!enabled) return
    let stale = false
    let fetching = false
    async function refresh() {
      if (fetching || stale) return
      const today = new Date().toISOString().slice(0, 10)
      let cached = initialRates
      try {
        const { items, updated } = JSON.parse(localStorage.getItem(key) || '{}')
        cached = merge(items, today)
        setRates(cached)
        if (updated === today) return
      } catch {
        /* storage unavailable */
      }
      if (!navigator.onLine) return
      fetching = true
      try {
        const response = await fetch('https://api.frankfurter.dev/v2/rates', {
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          signal: AbortSignal.timeout(8000),
        })
        if (!response.ok || stale) return
        const list = await response.json()
        if (stale || !Array.isArray(list)) return
        const fresh = merge(list, today, cached)
        setRates(fresh)
        const items = Object.entries(fresh).map(([quote, value]) => ({ base: 'EUR', quote, ...value }))
        localStorage.setItem(key, JSON.stringify({ items, updated: today }))
      } catch {
        /* keep the most recent usable rates */
      } finally {
        fetching = false
      }
    }
    refresh()
    window.addEventListener('online', refresh)
    const timer = window.setInterval(refresh, 86400000)
    return () => {
      stale = true
      window.removeEventListener('online', refresh)
      window.clearInterval(timer)
    }
  }, [enabled])
  return rates
}
