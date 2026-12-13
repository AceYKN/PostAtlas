export type StampStock = { value: number; count: number }

export type StampPlan = {
  status: 'covered' | 'exact' | 'overpay' | 'short'
  target: number
  total: number
  overpay: number
  remaining: number
  picks: StampStock[]
}

/**
 * Finds a stamp combination from available stock in integer minor units.
 * Priority: exact target first, then smallest overpayment, then fewest stamps.
 */
export function solveStamps(targetMinor: number, stock: StampStock[]): StampPlan {
  const target = Math.max(0, Math.round(targetMinor))
  if (target === 0) {
    return { status: 'covered', target: 0, total: 0, overpay: 0, remaining: 0, picks: [] }
  }
  const merged = new Map<number, number>()
  for (const item of stock) {
    const v = Math.round(item.value)
    const c = Math.floor(item.count)
    if (v > 0 && c > 0) merged.set(v, (merged.get(v) || 0) + c)
  }
  const items = [...merged.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.value - a.value)

  const maxAvailable = items.reduce((sum, x) => sum + x.value * x.count, 0)
  if (maxAvailable < target) {
    return {
      status: 'short',
      target,
      total: maxAvailable,
      overpay: 0,
      remaining: target - maxAvailable,
      picks: items,
    }
  }

  // Cap DP table sensibly: any optimal non-dominated overpay is strictly < target + maxStamp.
  const maxStamp = items[0].value
  const limit = Math.min(maxAvailable, target + maxStamp)

  // If values are large (e.g. > 50000 minor units), scale by GCD of target & stamp values.
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
  let step = items.reduce((g, x) => gcd(g, x.value), target)
  if (step < 1) step = 1
  const scaledLimit = Math.ceil(limit / step)

  if (scaledLimit <= 40000) {
    const INF = 1e9
    const dp = new Int32Array(scaledLimit + 1).fill(INF)
    const prevSum = new Int32Array(scaledLimit + 1).fill(-1)
    const prevIdx = new Int32Array(scaledLimit + 1).fill(-1)
    const prevTake = new Int32Array(scaledLimit + 1).fill(0)
    dp[0] = 0

    for (let idx = 0; idx < items.length; idx++) {
      const val = items[idx].value / step
      const count = Math.min(items[idx].count, Math.ceil(scaledLimit / val))
      for (let s = scaledLimit; s >= 0; s--) {
        if (dp[s] === INF) continue
        for (let k = 1; k <= count; k++) {
          const ns = s + k * val
          if (ns > scaledLimit) break
          const cand = dp[s] + k
          if (cand < dp[ns]) {
            dp[ns] = cand
            prevSum[ns] = s
            prevIdx[ns] = idx
            prevTake[ns] = k
          }
        }
      }
    }

    const minScaledTarget = Math.ceil(target / step)
    let best = -1
    for (let s = minScaledTarget; s <= scaledLimit; s++) {
      if (dp[s] < INF) {
        best = s
        break
      }
    }
    if (best !== -1) {
      const counts = new Map<number, number>()
      let cur = best
      while (cur > 0) {
        const idx = prevIdx[cur]
        const take = prevTake[cur]
        const val = items[idx].value
        counts.set(val, (counts.get(val) || 0) + take)
        cur = prevSum[cur]
      }
      const total = best * step
      const picks = [...counts.entries()]
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.value - a.value)
      return {
        status: total === target ? 'exact' : 'overpay',
        target,
        total,
        overpay: total - target,
        remaining: 0,
        picks,
      }
    }
  }

  // Greedy fallback for unusually large coprime minor-unit scales
  let sum = 0
  const picks: StampStock[] = []
  for (const { value, count } of items) {
    if (sum >= target) break
    const need = Math.min(count, Math.floor((target - sum) / value))
    if (need > 0) {
      picks.push({ value, count: need })
      sum += need * value
    }
  }
  if (sum < target) {
    for (let i = items.length - 1; i >= 0; i--) {
      const { value, count } = items[i]
      const used = picks.find((p) => p.value === value)?.count || 0
      if (used < count && sum + value >= target) {
        const existing = picks.find((p) => p.value === value)
        if (existing) existing.count += 1
        else picks.push({ value, count: 1 })
        sum += value
        break
      }
    }
  }
  return {
    status: sum === target ? 'exact' : sum > target ? 'overpay' : 'short',
    target,
    total: sum,
    overpay: Math.max(0, sum - target),
    remaining: Math.max(0, target - sum),
    picks: picks.sort((a, b) => b.value - a.value),
  }
}

export const commonDenominations: Record<string, number[]> = {
  CNY: [10, 20, 50, 80, 120, 150, 200, 300, 450, 500],
  JPY: [1, 2, 5, 10, 15, 20, 50, 85, 100, 110, 140, 180],
  USD: [1, 5, 10, 20, 56, 73, 165],
  EUR: [5, 10, 20, 50, 85, 95, 125, 180],
  GBP: [1, 2, 5, 10, 20, 50, 100, 200, 280],
  TWD: [100, 200, 500, 600, 800, 1000, 1100, 1200, 1500],
  HKD: [10, 20, 50, 100, 200, 220, 280, 400, 500],
  MOP: [50, 100, 200, 250, 300, 400, 500, 600],
  CAD: [10, 25, 50, 100, 140, 292],
  AUD: [5, 10, 20, 50, 150, 300],
  SGD: [5, 10, 20, 50, 70, 85, 100, 155],
  CHF: [10, 20, 50, 100, 120, 190, 250],
}
