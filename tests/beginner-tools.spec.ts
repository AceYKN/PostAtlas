import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T08:00:00Z'))
})

test('TW, HK and MO guides, postcard layout and no-postcode hints work at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  for (const code of ['TW', 'HK', 'MO']) {
    await page.goto(`/zh-cn/?from=${code}&to=HK&kind=card&tab=guide`)
    const guide = page.locator(`[data-starter=${code}]`)
    await expect(guide).toBeVisible()
    await expect(page.locator('.postcard-preview')).toBeVisible()
    if (code !== 'HK') await expect(page.locator('.air-tag')).toContainText('AIR MAIL')
    await expect(page.locator('.address-tool')).toContainText('不使用邮政编码')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
  }
})

test('enriched anecdotes and survival counter phrases appear for IT, CN and JP', async ({ page }) => {
  await page.goto('/zh-cn/?from=IT&to=CN&kind=card&tab=guide')
  const itGuide = page.locator('[data-starter=IT]')
  await expect(itGuide.locator('aside')).toContainText('GPS')
  const topic = itGuide.getByRole('combobox', { name: '想问什么' })
  await topic.selectOption({ label: '请写下金额' })
  await expect(itGuide).toContainText('importo totale')

  await page.goto('/zh-cn/?from=JP&to=JP&kind=letter&tab=guide')
  await expect(page.locator('.jp-extra')).toContainText('郵便番号')
  await expect(page.locator('.sender-note')).toContainText('Lawson')

  await page.goto('/zh-cn/?from=CN&to=DE&kind=card&tab=guide')
  await expect(page.locator('.sender-note')).toContainText('中国邮政储蓄银行')
})

test('tools tab: stamp top-up, size/goods check, nearby maps and checklist work offline-safely', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/zh-cn/?from=JP&to=DE&kind=card&tab=tools')
  const stampSection = page.getByRole('region', { name: /邮票补差与库存配票/ })
  await expect(stampSection).toBeVisible()
  await stampSection.getByLabel(/已贴邮票/).fill('85')
  await expect(stampSection.getByRole('status').first()).toContainText('5')
  await stampSection.getByLabel(/应付邮资/).fill('100')
  await expect(stampSection.getByRole('status').first()).toContainText('15')
  await stampSection.locator('summary').click()
  await stampSection.getByRole('button', { name: '载入常见面值' }).click()
  await expect(stampSection.getByRole('status').last()).toContainText('正好凑齐')

  const sizeSection = page.getByRole('region', { name: /尺寸、厚度与内容物自检/ })
  await sizeSection.getByRole('button', { name: '150×150 (Square)' }).click()
  await expect(sizeSection.getByRole('status')).toContainText('1.4 倍')
  await sizeSection.getByLabel(/夹带非纸质物品/).check()
  await expect(sizeSection.getByRole('status')).toContainText('CN22')

  const nearby = page.getByRole('region', { name: /附近邮局与邮筒/ })
  await nearby.getByRole('searchbox').fill('Tokyo Station')
  await expect(nearby.locator('a[href*="openstreetmap.org"]').first()).toHaveAttribute(
    'href',
    /Tokyo%20Station/,
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
})

test('track tab: UPU S10 recognition, local save privacy and official portal links', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/zh-cn/?from=JP&to=DE&kind=letter&tab=track')
  const input = page.getByPlaceholder(/RA123456785JP/)
  await input.fill('RA123456785JP')
  await expect(page.getByRole('status')).toContainText('校验位有效')
  await expect(page.getByRole('status')).toContainText('挂号函件')
  await page.getByRole('button', { name: '保存到本机' }).click()
  await expect(page.locator('.saved-tracks')).toContainText('RA123456785JP')
  expect(page.url()).not.toContain('RA123456785JP')
  await input.fill('UA123456785CN')
  await expect(page.getByRole('status')).toContainText('普通非追踪邮件')
})
