import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T09:00:00Z'))
})

test('China Post references stay outside quotes and do not appear for registered service', async ({
  page,
}) => {
  await page.goto('/zh-cn/?from=CN&to=JP&kind=letter&w=20.01')
  const ref = page.getByRole('region', { name: '参考资费 · 收寄待核' })
  await expect(ref).toBeVisible()
  await expect(page.locator('.amount')).toHaveText([/6\.00/, /22\.00/])
  await expect(ref.locator('bdi')).toHaveText([/3\.90/, /5\.00/])
  await expect(ref).toContainText('发布日期 · 2019-10-29')
  await expect(ref.locator('a')).toHaveAttribute(
    'href',
    'https://www.chinapost.com.cn/cn/report/1910/11959-1.html',
  )
  await page.getByRole('button', { name: '挂号', exact: true }).click()
  await expect(ref).toHaveCount(0)
  await page.getByRole('button', { name: '全部', exact: true }).click()
  await page.getByRole('spinbutton').fill('')
  await expect(ref).toContainText('每续 10 g')
  await expect(ref.locator('bdi')).toHaveCount(0)
  await page.getByRole('spinbutton').fill('0')
  await expect(ref).toHaveCount(0)
  await page.locator('.type select').selectOption('card')
  await expect(ref.locator('bdi')).toHaveText([/3\.50/, /4\.50/])
  await expect(page.locator('.amount')).toHaveText(/5\.00/)
})

test('India, Malaysia, US and Australia use their own reference lines; HK remains separate', async ({
  page,
}) => {
  for (const [to, amounts] of [
    ['IN', [/3\.50/]],
    ['MY', [/3\.50/]],
    ['US', [/4\.00/, /5\.50/]],
    ['AU', [/3\.50/, /5\.50/]],
    ['HK', []],
  ] as const) {
    await page.goto('/en/?from=CN&to=' + to + '&w=20')
    await expect(page.locator('.country').first()).toContainText('China')
    await expect(page.locator('.tariff-reference bdi')).toHaveText([...amounts])
  }
  await page.goto('/en/?from=CN&to=JP&w=20&unit=invalid')
  await expect(page.locator('.missing')).toContainText('valid weight')
  await expect(page.locator('.tariff-reference')).toHaveCount(0)
})

test('reference-only route at 320px in all locales does not imply service or suspension', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 750 })
  for (const lang of ['zh-cn', 'zh-tw', 'en', 'ja', 'de']) {
    await page.goto('/' + lang + '/?from=CN&to=RU&w=2000')
    await expect(page.locator('.tariff-reference')).toContainText('SAL')
    await expect(page.locator('.row, .filters, .missing')).toHaveCount(0)
    await page.locator('.currency select').selectOption('USD')
    await expect(page.locator('.tariff-reference bdi').last()).toContainText('USD')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('unconfirmed air prices are shown only as references for Ukraine', async ({ page }) => {
  await page.goto('/zh-cn/?from=CN&to=UA&kind=card&tab=rates')
  await expect(page.locator('.tariff-reference bdi')).toHaveText([/3\.50/, /4\.50/, /5\.00/])
  await expect(page.locator('.row, .filters, .missing')).toHaveCount(0)
  await page.goto('/zh-cn/?from=CN&to=PH&kind=card&tab=rates')
  await expect(page.locator('.tariff-reference bdi')).toHaveText([/3\.50/])
  await expect(page.locator('.amount')).toHaveText(/5\.00/)
})
