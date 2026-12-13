import { expect, test } from '@playwright/test'
for (const [from, to, oldPrice, newPrice] of [
  ['FR', 'US', '2.25', '2.45'],
  ['NL', 'US', '2.11', '2.30'],
  ['BE', 'FR', '3.07', '3.36'],
  ['SE', 'DE', '44', '48'],
]) {
  test(from + ' midnight UI and offline provenance', async ({ context, page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width: 375, height: 740 })
    await page.clock.setFixedTime(new Date('2026-12-31T22:59:59.999Z'))
    await page.goto('/en/?from=' + from + '&to=' + to + '&kind=letter&w=20')
    await expect(page.locator('.amount').first()).toContainText(oldPrice)
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await context.setOffline(true)
    await page.clock.setFixedTime(new Date('2026-12-31T23:00:00.000Z'))
    await page.reload()
    await expect(page.locator('.amount').first()).toContainText(newPrice)
    await page.getByRole('button', { name: 'Rate table' }).click()
    await expect(page.locator('tbody tr td').first()).toContainText(newPrice)
    await page.locator('tbody tr button').first().click()
    await expect(page.locator('.amount').first()).toContainText(newPrice)
    await page.locator('.row').first().click()
    await expect(page.locator('.details')).toContainText('2026-12-13')
    await page.clock.setFixedTime(new Date('2027-01-12T23:00:00Z'))
    await page.reload()
    await expect(page.locator('.missing')).toContainText('Rates need review')
    await expect(page.locator('.amount')).toHaveCount(0)
    expect(errors).toEqual([])
  })
}
