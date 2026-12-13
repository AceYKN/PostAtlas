import { test, expect } from '@playwright/test'
import { actions, references, verified } from '../packages/ui/ChinaGuide/sources'
import { copy } from '../packages/ui/ChinaGuide/copy'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T07:00:00Z'))
})

test('mainland China: five locales show postcard steps, official sources and the same calculator route', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 320, height: 800 })
  for (const lang of ['zh-CN', 'zh-TW', 'en', 'ja', 'de'] as const) {
    await page.goto('/' + lang.toLowerCase() + '/?from=CN&to=JP&kind=card&w=0.101&unit=kg&tab=guide')
    const guide = page.locator('.cn-mail')
    await expect(guide.locator('ol li')).toHaveCount(3)
    await expect(guide.locator('.cn-postcard .cn-stamp')).toBeVisible()
    for (const id of ['title', 'call', 'language', 'payment', 'card', 'first', 'register'] as const)
      await expect(guide).toContainText(copy[id][lang])
    await expect(guide).not.toContainText(copy.box[lang])
    await guide.locator('details summary').click()
    await expect(guide.locator('time')).toHaveAttribute('datetime', verified.checked)
    const hrefs = await guide
      .locator('a')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')))
    expect(hrefs).toEqual([...Object.values(actions), ...Object.values(references)].map((x) => x.url))
    for (const href of hrefs) {
      const url = new URL(href!)
      expect(url.protocol).toBe('https:')
      expect(url.hostname).toMatch(
        /^(www\.chinapost\.com\.cn|iframe\.chinapost\.com\.cn|www\.spb\.gov\.cn|www\.upu\.int|jiyou\.11185\.cn)$/,
      )
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    await guide.getByRole('button', { name: copy.rates[lang] }).click()
    await expect(page).toHaveURL(/from=CN&to=JP&kind=card&w=0\.101&unit=kg&tab=rates/)
    await expect(page.locator('.type select')).toHaveValue('card')
  }
  expect(errors).toEqual([])
})

test('inspection, regional and non-mainland routes do not inherit unsuitable steps', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const guide = page.locator('.cn-mail')
  await page.goto('/en/?from=CN&to=CN&kind=printed&w=101&tab=guide')
  await expect(guide).toContainText('open for inspection')
  await expect(guide).not.toContainText('postbox')
  await expect(guide.locator('.cn-sketch')).toHaveCount(0)
  await guide.locator('button').click()
  await expect(page.locator('.amount')).toHaveCount(4)
  await expect(page.locator('.type select')).toHaveValue('printed')
  await page.goto('/en/?from=CN&to=DE&kind=printed&tab=guide')
  await expect(guide).toContainText(copy.outside.en)
  await expect(guide.locator('ol,button,.cn-sketch')).toHaveCount(0)
  await page.goto('/en/?from=CN&to=CN&kind=letter&tab=guide')
  await expect(guide).toContainText('last collection')
  for (const to of ['HK', 'MO', 'TW']) {
    await page.goto('/en/?from=CN&to=' + to + '&kind=letter&tab=guide')
    await expect(guide).toContainText(copy.other.en)
    await expect(guide).not.toContainText('last collection')
    await expect(guide.locator('.cn-sketch')).toHaveCount(0)
  }
  await page.setViewportSize({ width: 1280, height: 820 })
  await page.goto('/en/?from=CN&to=JP&kind=letter&tab=guide')
  await expect(guide.locator('.cn-sketch')).toBeVisible()
  await expect(guide.locator('.cn-postcard')).toHaveCount(0)
  await expect(guide).toContainText('paper documents')
  await page.goto('/en/?from=JP&to=CN&kind=card&tab=guide')
  await expect(page.locator('.country-guide')).toBeVisible()
  await expect(guide).toHaveCount(0)
})
