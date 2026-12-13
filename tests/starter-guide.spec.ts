import { test, expect } from '@playwright/test'
import data from '../packages/ui/guide-data.json' with { type: 'json' }
import { words } from '../packages/ui/StarterGuide/copy'
import { ui } from '../packages/ui/CounterCard/messages'
import { questions } from '../packages/ui/StarterGuide/questions'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T06:00:00Z'))
  await page.setViewportSize({ width: 320, height: 740 })
})

test('guide directory: exact code, operator and shared links keep the item and destination', async ({
  page,
}) => {
  await page.goto('/zh-cn/?from=AQ&to=CN&kind=card&w=0.024&unit=kg&tab=guide')
  const open = page.getByRole('button', { name: /按寄出地找新手指南/ })
  await expect(open).toContainText(String(data.length + 2))
  await open.click()
  const menu = page.getByRole('dialog')
  await expect(menu.locator('a')).toHaveCount(data.length + 2)
  const search = menu.getByRole('searchbox')
  await search.fill('Royal Mail')
  const gb = menu.locator('a[data-origin=GB]')
  await expect(gb).toHaveAttribute('href', '?from=GB&to=CN&kind=card&w=0.024&unit=kg&tab=guide')
  await search.fill('not a real operator')
  await expect(menu.getByRole('status')).toBeVisible()
  await search.fill('IN')
  await search.press('Enter')
  await expect(menu).not.toBeVisible()
  await expect(page.locator('[data-starter=IN]')).toBeVisible()
  await expect(page).toHaveURL(/from=IN&to=CN&kind=card&w=0.024&unit=kg&tab=guide/)
  await page.reload()
  await expect(page.locator('[data-starter=IN]')).toBeVisible()
  await open.click()
  await search.fill('日本')
  await search.press('ArrowDown')
  await expect(menu.locator('[data-origin=JP]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('.jp-postcard')).toBeVisible()
  await expect(page.locator('[data-starter]')).toHaveCount(0)
  await page.locator('nav button').first().click()
  await expect(page).toHaveURL(/from=JP&to=CN&kind=card&w=0.024&unit=kg&tab=rates/)
})

test('foreign-language card: route-neutral examples, RTL, local instructions and full screen', async ({
  page,
}) => {
  test.setTimeout(60000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const row = data.find((g) => g.code === 'AE')!
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  for (const lang of ['zh-CN', 'zh-TW', 'en', 'ja', 'de'] as const) {
    await page.setViewportSize({ width: 320, height: 710 })
    await page.goto('/' + lang.toLowerCase() + '/?from=AE&to=GS&kind=letter&tab=guide')
    const guide = page.locator('[data-starter=AE]')
    const card = guide.getByRole('region', { name: ui.title[lang] })
    await expect(card).toContainText(questions.ar[0])
    await expect(guide.locator('time')).toHaveAttribute('datetime', row.checked)
    const change = guide.getByRole('combobox', { name: words.body[lang] })
    await expect(change).toHaveValue(lang.startsWith('zh') ? 'zh-CN' : 'en')
    await change.selectOption('zh-CN')
    await expect(card).toContainText(row.language)
    await change.selectOption('en')
    await expect(card).toContainText(row.en.language)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    const show = card.getByRole('button', { name: ui.show[lang] })
    await show.click()
    const screen = page.getByRole('dialog')
    await expect(screen.locator('p')).toHaveCSS('direction', 'rtl')
    await page.setViewportSize({ width: 740, height: 320 })
    await page.keyboard.press('ArrowRight')
    await expect(screen).toContainText(questions.ar[1])
    await page.keyboard.press('ArrowRight')
    await expect(screen.locator('p')).toHaveText(row.phrase)
    await expect(screen).not.toContainText('←')
    expect(await screen.evaluate((el) => el.scrollWidth <= innerWidth + 1)).toBe(true)
    await page.keyboard.press('Escape')
    await expect(show).toBeFocused()
  }
  expect(errors).toEqual([])
})

test('unpriced routes still have guides; suspended routes and printed matter have no posting prompt', async ({
  page,
}) => {
  await page.goto('/en/?from=US&to=AQ&kind=card&tab=guide')
  const guide = page.locator('[data-starter=US]')
  await expect(guide.getByRole('status')).toContainText('No rates')
  await expect(guide.getByRole('region', { name: ui.title.en })).toBeVisible()
  await expect(guide.locator('.amount')).toHaveCount(0)
  const step = guide.locator('details[data-after-check]')
  await expect(step.locator('ol')).not.toBeVisible()
  await step.locator('summary').click()
  await expect(step.locator('ol')).toBeVisible()
  await page.goto('/en/?from=US&to=AF&kind=letter&tab=guide')
  await expect(guide.getByRole('status')).toContainText('Service suspended')
  await expect(guide.locator('ol,button,dialog,aside')).toHaveCount(0)
  await expect(guide.locator('a').first()).toBeVisible()
  await page.goto('/en/?from=US&to=CN&kind=printed&tab=guide')
  await expect(guide).toContainText('printed matter')
  await expect(guide.locator('ol,button,dialog,aside')).toHaveCount(0)
})

for (let start = 0; start < data.length; start += 20) {
  test('starter-guide directory and source sweep · ' + start, async ({ page }) => {
    test.setTimeout(120000)
    await page.goto('/zh-cn/?from=CN&to=CN&kind=letter&tab=guide')
    for (const item of data.slice(start, start + 20)) {
      await page.getByRole('button', { name: /按寄出地找新手指南/ }).click()
      await page.locator('a[data-origin=' + item.code + ']').click()
      const guide = page.locator('[data-starter=' + item.code + ']')
      await expect(guide).toBeVisible()
      const links = guide.getByRole('region', { name: words.official['zh-CN'] }).locator('a')
      expect(await links.evaluateAll((ns) => ns.map((n) => n.getAttribute('href')))).toEqual(
        item.sources.map((s) => s.url),
      )
      const confirm = guide.locator('details[data-after-check] > summary')
      if (await confirm.count()) await confirm.click()
      await expect(guide).toContainText(item.stamp)
      await expect(guide).toContainText(item.mail)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        item.code,
      ).toBe(true)
      const example = guide.getByRole('combobox', { name: ui.topic['zh-CN'] })
      await example.selectOption({ index: questions[item.lang.split('-')[0]] ? 2 : 0 })
      await expect(guide).toContainText(item.phrase)
      const note = (item as { anecdote?: { text: string; url: string } }).anecdote
      if (note) {
        await expect(guide.locator('aside')).toContainText(note.text)
        await expect(guide.locator('aside a')).toHaveAttribute('href', note.url)
      }
    }
  })
}
