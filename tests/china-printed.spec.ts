import { test, expect } from '@playwright/test'
import guide from '../packages/postal-data/CN-guide.json' with { type: 'json' }

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T10:00:00Z'))
})

test('domestic printed matter: rates, counter inspection, filtering and tier drill-down', async ({
  page,
}) => {
  await page.goto('/zh-cn/?from=CN&to=CN&kind=printed&w=101&unit=g')
  const prices = page.locator('.amount')
  await expect(prices).toHaveText([/1\.00/, /1\.60/, /4\.00/, /4\.60/])
  await expect(page.locator('.row .method')).toHaveText(Array(4).fill('邮局办理'))
  await expect(page.getByText(/同一市属城区/)).toBeVisible()
  await page.getByRole('button', { name: '挂号', exact: true }).click()
  await expect(prices).toHaveText([/4\.00/, /4\.60/])
  await page.locator('.row').last().click()
  const detail = page.locator('.details')
  await expect(detail).toContainText('验视')
  await expect(detail).toContainText('印刷品 · ≤ 200 g')
  await expect(detail).toContainText(/1\.60.*3\.00/)
  await expect(detail.locator('.sources a').first()).toHaveAttribute('href', guide.domestic)
  await expect(detail.locator('.sources a').last()).toHaveAttribute('href', guide.terms)
  for (const label of ['可投筒', '可追踪']) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await expect(prices).toHaveCount(0)
  }
  await page.getByRole('button', { name: '全部', exact: true }).click()
  await page.getByRole('button', { name: '阶梯资费', exact: true }).click()
  await expect(page.locator('tbody tr')).toHaveCount(50)
  await expect(page.locator('tbody tr').last().locator('td')).toHaveText([
    /10\.60/,
    /20\.80/,
    /13\.60/,
    /23\.80/,
  ])
  await page.locator('tbody button').last().click()
  await expect(page.getByRole('spinbutton')).toHaveValue('5000')
  await expect(prices).toHaveText([/10\.60/, /13\.60/, /20\.80/, /23\.80/])
  await page.getByRole('spinbutton').fill('5000.01')
  await expect(page.locator('.missing')).toContainText('5 kg')
  await expect(prices).toHaveCount(0)
  await page.getByRole('spinbutton').fill('101')
  await page.locator('.type select').selectOption('letter')
  await expect(prices).toHaveText([/5\.20/, /8\.00/, /8\.20/, /11\.00/])
  await page.locator('.type select').selectOption('card')
  await expect(prices).toHaveText(/0\.80/)
})

test('leaving the priced region never substitutes letter or postcard rates', async ({ page }) => {
  for (const to of ['JP', 'TW']) {
    await page.goto('/zh-cn/?from=CN&to=' + to + '&kind=printed&w=101')
    await expect(page.locator('.type select')).toHaveValue('printed')
    await expect(page.locator('.missing')).toBeVisible()
    await expect(page.locator('.amount,.tariff-reference')).toHaveCount(0)
    await page.locator('.type select').selectOption('letter')
    await expect(page.locator('.amount').first()).toBeVisible()
    await expect(page.locator('.type option[value=printed]')).toHaveCount(0)
  }
  await page.goto('/en/?from=NG&to=NG&kind=printed&w=20&tab=guide')
  await expect(page.locator('.country-guide')).toBeVisible()
  await expect(page.locator('.goods-guide')).toHaveCount(0)
})

test('China guide separates operator goods pages from domestic rates on small screens', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  for (const lang of ['zh-cn', 'zh-tw', 'en', 'ja', 'de']) {
    await page.goto('/' + lang + '/?from=CN&to=JP&kind=letter&w=0.10001&unit=kg&tab=guide')
    const goods = page.locator('.goods-guide')
    await goods.locator('summary').click()
    await expect(goods).toContainText('2026')
    await expect(goods.locator('a')).toHaveCount(6)
    expect(
      await goods.locator('a').evaluateAll((links) => links.map((link) => link.getAttribute('href'))),
    ).toEqual([guide.quote, guide.packet, guide.parcel, guide.ems, guide.courier, guide.notice])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    await page.locator('.country-guide .letter-actions button').first().click()
    await expect(page.locator('.type select')).toHaveValue('printed')
    await expect(page.locator('.amount')).toHaveText([/1[.,]00/, /1[.,]60/, /4[.,]00/, /4[.,]60/])
    await expect(page).toHaveURL(/from=CN&to=CN&kind=printed/)
    await page.reload()
    await expect(page.locator('.amount')).toHaveCount(4)
    await page.locator('.row').last().click()
    await expect(page.locator('.details')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
  }
  expect(errors).toEqual([])
})
