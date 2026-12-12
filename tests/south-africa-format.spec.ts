import { test, expect } from '@playwright/test'
const labels = {
  'zh-cn': ['自备小信封', '自备长方形明信片，不装信封', '阶梯资费', '签收确认'],
  'zh-tw': ['自備小信封', '自備長方形明信片，不裝信封', '級距郵資', '簽收確認'],
  en: [
    'Your own small envelope',
    'Your own rectangular postcard, no envelope',
    'Rate table',
    'Signature',
  ],
  ja: ['持ち込みの小型封筒', '持ち込みの長方形のはがき（封筒なし）', '料金表', '署名'],
  de: [
    'Eigener kleiner Umschlag',
    'Eigene rechteckige Postkarte ohne Umschlag',
    'Preistabelle',
    'Unterschrift',
  ],
}

for (const width of [375, 1280])
  for (const [locale, [envelope, card, table, signed]] of Object.entries(labels)) {
    test('ZA size stays visible on rows and tiers · ' + locale + ' · ' + width, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text())
      })
      await page.setViewportSize({ width, height: 850 })
      await page.clock.setFixedTime(new Date('2026-12-13T12:00:00Z'))
      const route = async (to: string, kind = 'letter', w = '50', from = 'ZA') => {
        await page.goto(
          '/' + locale + '/?from=' + from + '&to=' + to + '&kind=' + kind + '&w=' + w + '&unit=g',
        )
        await expect(page.locator('.filters button').first()).toBeVisible()
      }
      const noOverflow = async () => {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true)
      }
      await route('ZA')
      const size = page.locator('p').filter({ hasText: envelope })
      await expect(size).toBeVisible()
      await expect(size).toContainText('140 × 90 – 235 × 120 mm · ≤ 5 mm · ≤ 50 g')
      await expect(page.locator('.row')).toHaveCount(2)
      await expect(page.locator('.row').last().locator('.proof')).toHaveText(signed)
      await expect(page.locator('.row').last().locator('.amount')).toContainText(/49[.,]55/)
      await noOverflow()
      await page.getByRole('button', { name: table, exact: true }).click()
      await expect(page.locator('tbody tr')).toHaveCount(1)
      await expect(page.locator('table')).toContainText(/7[.,]10/)
      await expect(page.locator('table')).toContainText(/49[.,]55/)
      await expect(size).toBeVisible()
      await noOverflow()
      await route('ZA', 'card', '50')
      const condition = page.locator('p').filter({ hasText: card })
      await expect(condition).toContainText('140 × 90 – 235 × 120 mm · ≤ 0.295 mm · ≤ 10 g')
      await expect(page.locator('.row')).toHaveCount(1)
      await noOverflow()
      await route('BW', 'letter')
      await expect(size).toContainText('≤ 235 × 120 × 5 mm · ≤ 50 g')
      await expect(page.locator('.row')).toHaveCount(2)
      await expect(page.locator('.amount').first()).toContainText(/10[.,]90/)
      await page.getByRole('button', { name: table, exact: true }).click()
      await expect(page.locator('table')).toContainText(/12[.,]95/)
      await expect(size).toBeVisible()
      await noOverflow()
      await route('BW', 'card')
      await expect(condition).toContainText('≤ 235 × 120 mm · ≤ 10 g')
      await expect(page.locator('.amount').first()).toContainText(/8[.,]73/)
      await expect(page.locator('.amount').last()).toContainText(/14[.,]35/)
      await noOverflow()
      await route('CN', 'letter')
      await expect(page.locator('.row')).toHaveCount(1)
      await expect(page.locator('.amount')).toContainText(/16[.,]80/)
      await page.getByRole('spinbutton').fill('50.001')
      await expect(page.locator('.missing')).toBeVisible()
      await expect(size).toHaveCount(0)
      await expect(page.locator('.amount')).toHaveCount(0)
      await route('SN', 'letter', '20', 'SN')
      await expect(page.locator('.row')).toHaveCount(2)
      await expect(size).toHaveCount(0)
      await expect(page.locator('.row').last().locator('.proof')).not.toHaveText(signed)
      expect(errors).toEqual([])
    })
  }

test('ZA signature and tracking filter is limited to local registered documents', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T12:00:00Z'))
  for (const to of ['ZA', 'CN']) {
    await page.goto('/en/?from=ZA&to=' + to + '&kind=letter&w=20')
    await page.locator('.filters').getByText('Tracked', { exact: true }).click()
    await expect(page.locator('.row')).toHaveCount(to === 'ZA' ? 1 : 0)
    if (to === 'ZA') await expect(page.locator('.amount')).toContainText('49.55')
  }
})
