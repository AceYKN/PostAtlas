import { test, expect } from '@playwright/test'
const labels = {
  'zh-cn': ['柜台领取', '已含 7.5% 增值税', '增值税', '阶梯资费'],
  'zh-tw': ['臨櫃領取', '已含 7.5% 加值稅', '加值稅', '級距郵資'],
  en: ['Counter delivery', 'Includes 7.5% VAT', 'VAT', 'Rate table'],
  ja: ['窓口受け取り', '付加価値税 7.5% 込み', '付加価値税', '料金表'],
  de: ['Schalterabholung', 'inkl. 7,5 % MwSt.', 'MwSt.', 'Preistabelle'],
}
for (const width of [375, 1280])
  for (const [locale, [counter, tax, vat, table]] of Object.entries(labels)) {
    test(
      'NG domestic counter and foreign tax-inclusive tiers · ' + locale + ' · ' + width,
      async ({ page }) => {
        const errors: string[] = []
        page.on('pageerror', (e) => errors.push(e.message))
        await page.setViewportSize({ width, height: 850 })
        await page.clock.setFixedTime(new Date('2026-12-13T10:00:00Z'))
        const route = async (to: string, w: string, kind = 'letter', unit = 'g') =>
          page.goto('/' + locale + '/?from=NG&to=' + to + '&w=' + w + '&unit=' + unit + '&kind=' + kind)
        const hint = page.locator('p').filter({ hasText: tax })
        const noOverflow = async () =>
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
          ).toBe(true)
        const weight = page.getByRole('spinbutton')
        const amount = page.locator('.amount')
        await route('NG', '20')
        await expect(page.locator('p').filter({ hasText: counter })).toBeVisible()
        await expect(amount).toContainText(/300[.,]00/)
        await expect(hint).toHaveCount(0)
        await page.getByRole('button', { name: table, exact: true }).click()
        await expect(page.locator('tbody tr')).toHaveCount(1)
        await expect(page.locator('tbody th')).toContainText('1–20 g')
        await weight.fill('21')
        await expect(page.locator('.missing')).toBeVisible()
        await expect(amount).toHaveCount(0)
        await route('AL', '0.021', 'letter', 'kg')
        await expect(hint).toBeVisible()
        await expect(amount.first()).toContainText(/9[.,]352[.,]50/)
        await expect(amount.last()).toContainText(/18[.,]812[.,]50/)
        await page.locator('.row').first().click()
        await expect(page.locator('.details')).toContainText('21–40 g')
        await expect(page.locator('.details')).toContainText(vat)
        await expect(page.locator('.details')).toContainText(/652[.,]50/)
        await expect(page.locator('.details a[href*="niposttariffcalculator.netlify.app"]')).toHaveCount(
          1,
        )
        await noOverflow()
        await route('AL', '')
        await expect(hint).toBeVisible()
        await expect(page.locator('tbody tr')).toHaveCount(2)
        await expect(page.locator('tbody th').first()).toHaveText('20 g')
        await expect(page.locator('tbody th').last()).toHaveText('21–40 g')
        await expect(page.locator('tbody tr').first()).toContainText(/8[.,]922[.,]50/)
        await noOverflow()
        await page.locator('tbody button').last().click()
        await expect(weight).toHaveValue('40')
        await expect(amount.first()).toContainText(/9[.,]352[.,]50/)
        for (const n of ['19', '20.5', '41']) {
          await weight.fill(n)
          await expect(page.locator('.missing')).toBeVisible()
          await expect(amount).toHaveCount(0)
          if (locale === 'en')
            await expect(page.locator('.missing h2')).toHaveText('No quote for this weight')
        }
        await route('US', '20')
        await expect(page.locator('.missing')).toBeVisible()
        await expect(hint).toHaveCount(0)
        await route('AL', '20', 'card')
        await expect(page.locator('.missing')).toBeVisible()
        await expect(hint).toHaveCount(0)
        expect(errors).toEqual([])
      },
    )
  }
