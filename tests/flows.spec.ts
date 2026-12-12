import { test, expect } from '@playwright/test'
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T09:00:00Z'))
})
test('rate boundaries, details, switching languages and route reversal', async ({ page }) => {
  await page.goto('/zh-cn/')
  await expect(page.locator('.row')).toHaveCount(3)
  await page.waitForURL(/from=JP/)
  await page.getByRole('spinbutton').fill('26')
  await page.getByRole('button', { name: '挂号', exact: true }).click()
  await expect(page.locator('.row')).toHaveCount(1)
  await page.locator('.row').click()
  await expect(page.locator('.details')).toContainText('460')
  await expect(page.locator('.amount')).toContainText('680')
  await page.getByLabel('语言').selectOption('en')
  await page.waitForURL(/en.*w=26/)
  await expect(page.locator('.amount').last()).toContainText('680')
  await page.getByLabel('Swap route').click()
  await expect(page.locator('.amount').first()).toContainText('1.80')
  await page.getByRole('button', { name: 'Rate table' }).click()
  await expect(page.locator('tbody tr')).toHaveCount(4)
})
test('search, postcard and estimate', async ({ page }) => {
  await page.goto('/en/')
  await page.waitForURL(/from=JP/)
  await page.locator('.country').last().click()
  await page.getByPlaceholder('Country, region or code').last().fill('riben')
  await page.getByRole('dialog').getByRole('button', { name: /Japan/ }).click()
  await expect(page.locator('.row')).toHaveCount(4)
  await page.locator('.type select').selectOption('card')
  await expect(page.locator('.amount').first()).toContainText('85')
  await page.locator('nav button').last().click()
  await page.locator('.apply').click()
  await expect(page.getByRole('spinbutton')).toHaveValue('15')
})
for (const lang of ['zh-cn', 'zh-tw', 'en', 'de', 'ja']) {
  test(lang + ' 320px and desktop', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/' + lang + '/')
    await page.waitForURL(/from=JP/)
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 750 })
      await page.locator('.row').last().click()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
    }
    expect(errors).toEqual([])
  })
}

test('exact code wins over name fragments and unknown routes stay unpriced', async ({ page }) => {
  await page.goto('/en/')
  await page.waitForURL(/from=JP/)
  await page.locator('.country').first().click()
  await page.keyboard.type('IN')
  await page.keyboard.press('Enter')
  await expect(page.locator('.country').first()).toContainText('India')
  await expect(page.locator('.missing')).toContainText('No rates')
  await expect(page.locator('.amount')).toHaveCount(0)
})
