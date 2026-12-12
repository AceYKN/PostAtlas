import { test, expect } from '@playwright/test'
import audit from '../packages/postal-data/audit.json' with { type: 'json' }
import jp from '../packages/postal-data/JP.json' with { type: 'json' }

test('cached rates expire at the posting zone midnight without stale HTML or hydration errors', async ({
  page,
  context,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  const last = Date.parse(audit.origins.JP.recheck + 'T23:59:59.999+09:00')
  await page.clock.setFixedTime(new Date(last))
  await page.goto('/en/?from=JP&to=DE&kind=letter&w=20')
  await expect(page.locator('.amount').first()).toContainText('120')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.reload()
  const weight = page.getByRole('spinbutton')
  await weight.fill('26')
  await expect(page.locator('.amount').last()).toContainText('680')
  await expect(weight).toBeFocused()
  await page.clock.setFixedTime(new Date(last + 1))
  await page.reload()
  await expect(page.locator('.missing')).toContainText('Rates need review')
  await expect(page.locator('.missing a')).toHaveAttribute('href', jp.international)
  await expect(page.locator('.amount')).toHaveCount(0)
  await expect(weight).toHaveValue('26')
  await weight.fill('20')
  await expect(weight).toBeFocused()
  await expect(page.locator('.amount')).toHaveCount(0)
  expect(errors).toEqual([])
})

test.describe('static shell without JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('offers a usable link rather than a frozen sample or disabled form', async ({ page }) => {
    await page.goto('/en/')
    // Playwright text selectors intentionally skip <noscript> descendants.
    const fallback = page.locator('body noscript')
    await expect(fallback.locator('p')).toBeVisible()
    await expect(fallback.locator('p')).toHaveText('Enable JavaScript and reload to look up postage.')
    const directory = fallback.locator('a')
    await expect(directory).toBeVisible()
    await expect(directory).toHaveText('UPU directory of postal operators')
    await expect(directory).toHaveAttribute('href', /^https:\/\/www\.upu\.int\//)
    await expect(page.locator('astro-island header')).not.toBeVisible()
    await expect(page.locator('.amount')).toHaveCount(0)
    await expect(page.getByRole('spinbutton')).toHaveCount(0)
  })
})
