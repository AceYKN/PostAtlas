import { expect, test } from '@playwright/test'

const cutover = new Date('2026-12-31T23:00:00.000Z').getTime()

test('a cached French route switches at Paris midnight and withholds after review', async ({
  context,
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date(cutover - 1))
  await page.goto('/en/?from=FR&to=US&kind=letter&w=20&unit=g')
  await expect(page.locator('.amount').first()).toContainText('2.25')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.clock.setFixedTime(new Date(cutover))
  await page.reload()
  await expect(page.locator('.amount').first()).toContainText('2.45')
  const weight = page.getByRole('spinbutton')
  await expect(weight).toHaveValue('20')
  await weight.fill('')
  await expect(page.locator('tbody tr').last()).toContainText('2,000')
  await expect(page.locator('tbody tr').last()).toContainText('44.00')
  await weight.fill('20')
  await page.clock.setFixedTime(new Date('2027-01-12T23:00:00.000Z'))
  await page.reload()
  await expect(page.locator('.missing')).toContainText('Rates need review')
  await expect(page.locator('.amount')).toHaveCount(0)
  expect(errors).toEqual([])
})
