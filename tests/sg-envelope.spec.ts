import { test, expect } from '@playwright/test'
import { translate } from '../packages/i18n/index'

test('Singapore envelopes preview and print only the selected side, preserving the other fields', async ({
  page,
}) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.setViewportSize({ width: 320, height: 740 })
  for (const lang of ['zh-CN', 'zh-TW', 'en', 'de', 'ja'] as const) {
    const t = translate(lang)
    await page.goto('/' + lang.toLowerCase() + '/?from=SG&to=CN&kind=letter&tab=guide')
    const tool = page.locator('.address-tool')
    const front = tool.getByRole('button', { name: t('sgFront'), exact: true })
    const back = tool.getByRole('button', { name: t('sgBack'), exact: true })
    await expect(front).toHaveAttribute('aria-pressed', 'true')
    const face = tool.locator('.sg-face')
    await expect(face).toContainText(t('sgZone'))
    await tool.getByLabel(t('receiver'), { exact: true }).fill('Example Recipient')
    await tool.locator('textarea').last().fill('Example Sender')
    await expect(face).toContainText('Example Recipient')
    await expect(face).not.toContainText('Example Sender')
    await expect(tool.getByRole('button', { name: t('sgPrintFront') })).toBeEnabled()
    await page.emulateMedia({ media: 'print' })
    await expect(tool.locator('.print-area')).toHaveText('Example Recipient\nCHINA')
    await page.emulateMedia({ media: 'screen' })
    await back.click()
    await expect(back).toHaveAttribute('aria-pressed', 'true')
    await expect(face).toContainText('Example Sender')
    await expect(face).not.toContainText('Example Recipient')
    await expect(face).toContainText(t('sgZone'))
    await expect(tool.getByRole('button', { name: t('sgPrintBack') })).toBeEnabled()
    await tool.getByRole('button', { name: t('copyText') }).click()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Example Sender')
    await page.emulateMedia({ media: 'print' })
    await expect(tool.locator('.print-area')).toHaveText('Example Sender')
    await page.emulateMedia({ media: 'screen' })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    await front.click()
    await expect(face).toContainText('Example Recipient')
    expect(await page.evaluate(() => JSON.stringify(localStorage) + location.href)).not.toContain(
      'Example',
    )
  }
})
test('other origins and Singapore postcards keep the regular address layout', async ({ page }) => {
  for (const route of [
    'from=SG&to=MY&kind=card',
    'from=MY&to=SG&kind=letter',
    'from=SG&to=CN&kind=printed',
  ]) {
    await page.goto('/en/?' + route + '&tab=guide')
    await expect(page.locator('.address-tool .return')).toBeVisible()
    await expect(page.locator('.sg-face,.sg-turn')).toHaveCount(0)
  }
})
