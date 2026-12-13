import { describe, expect, it } from 'vitest'
import areas from '../packages/postal-data/areas.json'
import { solveStamps } from '../packages/calculator/stamps'
import { parseTracking, s10CheckDigit, trackingPortals } from '../packages/calculator/tracking'

describe('solveStamps', () => {
  it('finds an exact combination with the fewest stamps', () => {
    const plan = solveStamps(100, [
      { value: 85, count: 2 },
      { value: 50, count: 2 },
      { value: 10, count: 5 },
      { value: 5, count: 5 },
    ])
    expect(plan.status).toBe('exact')
    expect(plan.total).toBe(100)
    expect(plan.overpay).toBe(0)
    expect(plan.picks).toEqual([{ value: 50, count: 2 }])
  })

  it('chooses the smallest overpayment when no exact combination exists', () => {
    const plan = solveStamps(450, [
      { value: 120, count: 3 },
      { value: 80, count: 3 },
    ])
    expect(plan.status).toBe('overpay')
    expect(plan.total).toBe(480)
    expect(plan.overpay).toBe(30)
    expect(plan.remaining).toBe(0)
  })

  it('reports shortfall when total stock is insufficient', () => {
    const plan = solveStamps(500, [{ value: 120, count: 3 }])
    expect(plan.status).toBe('short')
    expect(plan.total).toBe(360)
    expect(plan.remaining).toBe(140)
  })

  it('handles already-covered targets and merges duplicate denominations', () => {
    expect(solveStamps(0, [{ value: 100, count: 2 }]).status).toBe('covered')
    const merged = solveStamps(15, [
      { value: 5, count: 1 },
      { value: 5, count: 2 },
    ])
    expect(merged.status).toBe('exact')
    expect(merged.picks).toEqual([{ value: 5, count: 3 }])
  })
})

describe('parseTracking', () => {
  it('validates UPU S10 check digits, service classes and origin codes', () => {
    const check = s10CheckDigit('12345678')
    expect(check).toBe(5)
    const reg = parseTracking(`ra 1234-5678 ${check} jp`)
    expect(reg).toEqual({
      code: 'RA123456785JP',
      format: 's10',
      validCheckDigit: true,
      service: 'registered',
      origin: 'JP',
    })
    const bad = parseTracking('RA123456780JP')
    expect(bad?.validCheckDigit).toBe(false)
    const untracked = parseTracking(`UA12345678${check}CN`)
    expect(untracked?.service).toBe('untracked')
    expect(untracked?.origin).toBe('CN')
    const ems = parseTracking(`EA12345678${check}DE`)
    expect(ems?.service).toBe('ems')
  })

  it('falls back to generic format for carrier-specific tracking IDs', () => {
    expect(parseTracking('9400111899223344556677')).toEqual({
      code: '9400111899223344556677',
      format: 'generic',
    })
    expect(parseTracking('123')).toBeNull()
  })

  it('keeps verified unique HTTPS official tracking portals', () => {
    const seen = new Set<string>()
    for (const portal of trackingPortals) {
      expect(Object.hasOwn(areas, portal.code)).toBe(true)
      expect(seen.has(portal.code)).toBe(false)
      seen.add(portal.code)
      const u = new URL(portal.url)
      expect(u.protocol).toBe('https:')
    }
    expect(trackingPortals.length).toBeGreaterThanOrEqual(30)
  })
})
