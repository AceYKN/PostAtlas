import { test, expect, type Page } from '@playwright/test'
import { ui } from '../packages/ui/CounterCard/messages'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T05:00:00Z'))
})

async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
}

test('counter card follows service and type, keyboard focus and route changes', async ({ page }) => {
  await page.goto('/en/?from=JP&to=CN&kind=letter&w=20')
  await page.locator('.row').filter({ hasText: '航空便・書留' }).click()
  await page.locator('.details button').click()
  const card = page.getByRole('region', { name: 'At the counter' })
  await expect(card).toContainText('日本 → 中国 · 手紙 · 書留')
  await expect(card.locator('option[value=post]')).toHaveCount(0)
  const type = card.getByRole('combobox', { name: 'Mail type' })
  await type.focus()
  await type.selectOption('card')
  await expect(type).toBeFocused()
  await expect(card).toContainText('日本 → 中国 · はがき')
  await expect(card).not.toContainText('書留')
  await expect(card.locator('option[value=post]')).toHaveCount(1)
  await expect(page).toHaveURL(/kind=card/)
  const topic = card.getByRole('combobox', { name: 'Question' })
  await topic.selectOption('stamps')
  await expect(card).toContainText('必要な料金分の切手')
  await expect(card).toContainText('I’d like to put the stamps on myself')
  const show = card.getByRole('button', { name: 'Show full screen' })
  await show.focus()
  await page.keyboard.press('Enter')
  const screen = page.getByRole('dialog')
  await expect(screen).toBeVisible()
  await expect(screen.getByRole('button', { name: 'Close' })).toBeFocused()
  await expect(screen).not.toContainText('I’d like')
  await page.keyboard.press('ArrowRight')
  await expect(screen).toContainText('あといくら必要')
  await page.keyboard.press('ArrowLeft')
  await expect(screen).toContainText('必要な料金分の切手')
  await page.keyboard.press('Escape')
  await expect(screen).not.toBeVisible()
  await expect(show).toBeFocused()
  await page.locator('main .country').last().click()
  await page.getByRole('dialog').getByRole('textbox').fill('Germany')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(card).toContainText('日本 → ドイツ · はがき')
  await expect(topic).toHaveValue('quote')
  await page.locator('nav button').first().click()
  await expect(page.locator('.type select')).toHaveValue('card')
})

test('copy includes only the local phrase and route, never address details', async ({ page }) => {
  const secret = 'PRIVATE_SENTINEL_332'
  const requests: string[] = []
  page.on('request', (r) => requests.push(r.url() + (r.postData() || '')))
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          document.documentElement.dataset.copied = text
        },
      },
    })
  })
  await page.goto('/en/?from=CN&to=US&kind=letter&tab=guide')
  const card = page.getByRole('region', { name: 'At the counter' })
  await page.locator('.address-fields input').first().fill(secret)
  await page.locator('.address-fields textarea').last().fill(secret)
  await card.getByRole('combobox', { name: 'Question' }).selectOption('pay')
  await card.getByRole('button', { name: 'Copy phrase' }).click()
  await expect(page.locator('html')).toHaveAttribute(
    'data-copied',
    '中国 → 美国 · 信件\n能用境外发行的银行卡付款吗？如果不能，可以付现金吗？',
  )
  await expect(card.getByRole('button', { name: 'Copied' })).toBeVisible()
  await expect(card).not.toContainText(secret)
  expect(await page.evaluate(() => JSON.stringify(localStorage) + location.href)).not.toContain(secret)
  expect(requests.join('')).not.toContain(secret)
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
  })
  await card.getByRole('combobox', { name: 'Question' }).selectOption('extra')
  await card.getByRole('button', { name: 'Copy phrase' }).click()
  const manual = card.locator('textarea')
  await expect(manual).toBeFocused()
  await expect(manual).toHaveValue(/还差多少钱/)
  expect(await manual.evaluate((e: HTMLTextAreaElement) => [e.selectionStart, e.selectionEnd])).toEqual([
    0,
    (await manual.inputValue()).length,
  ])
  await card.getByRole('combobox', { name: 'Question' }).selectOption('stamps')
  await expect(manual).toHaveCount(0)
})

test('unsupported origin, unknown price, suspended route and inspection are distinct', async ({
  page,
}) => {
  await page.goto('/en/?from=DE&to=JP&tab=guide')
  const card = page.getByRole('region', { name: 'At the counter' })
  await expect(page.locator('.country-guide')).toBeVisible()
  await expect(card).toHaveCount(0)
  await page.goto('/en/?from=CN&to=CN&kind=printed&tab=guide')
  await expect(card).toContainText('国内 · 印刷品')
  await expect(card.locator('option[value=post]')).toHaveCount(0)
  await card.getByRole('combobox', { name: 'Question' }).selectOption('inspect')
  await expect(card).toContainText('封口')
  await page.goto('/en/?from=JP&to=RU&kind=letter&tab=guide')
  await expect(card).toContainText('Service suspended')
  await expect(card).toContainText('再開')
  await expect(card.locator('option[value=stamps]')).toHaveCount(0)
  await page.goto('/en/?from=CN&to=AQ&kind=letter&tab=guide')
  await expect(card).toContainText('现在能寄到这里吗')
  await expect(card).not.toContainText('Service suspended')
})

test('320 px, landscape and desktop: all five UI languages, dark mode and long names', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  for (const lang of ['zh-CN', 'zh-TW', 'en', 'ja', 'de'] as const) {
    await page.setViewportSize({ width: 320, height: 680 })
    await page.goto('/' + lang.toLowerCase() + '/?from=JP&to=GS&kind=card&tab=guide')
    const card = page.getByRole('region', { name: ui.title[lang] })
    await expect(card).toBeVisible()
    await noOverflow(page)
    await card.getByRole('combobox', { name: ui.topic[lang] }).selectOption('pay')
    await card.getByRole('button', { name: ui.show[lang] }).click()
    const screen = page.getByRole('dialog')
    await expect(screen).toContainText('海外で発行されたカード')
    for (const [width, height] of [
      [320, 680],
      [390, 844],
      [780, 360],
      [1280, 800],
    ]) {
      await page.setViewportSize({ width, height })
      await expect(screen).toBeVisible()
      expect(
        await screen.evaluate(
          (e) =>
            e.scrollWidth <= innerWidth + 1 &&
            Math.abs(e.getBoundingClientRect().height - innerHeight) < 2 &&
            Math.abs(e.getBoundingClientRect().width - innerWidth) < 2,
        ),
      ).toBe(true)
    }
    await screen.getByRole('button', { name: ui.next[lang] }).click()
    await expect(screen).toContainText('合計金額')
    await page.keyboard.press('Escape')
    await expect(card.getByRole('combobox', { name: ui.topic[lang] })).toHaveValue('total')
    await noOverflow(page)
  }
  expect(errors).toEqual([])
})
