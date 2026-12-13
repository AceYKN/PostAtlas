import { test, expect } from '@playwright/test'
import audit from '../packages/postal-data/audit.json' with { type: 'json' }
import { actions, references } from '../packages/ui/JapanGuide/sources'

for (const [locale, label] of Object.entries({
  'zh-cn': '从日本寄一张航空明信片',
  'zh-tw': '從日本寄一張航空明信片',
  en: 'Send an airmail postcard from Japan',
  ja: '日本から絵はがきを航空便で送る',
  de: 'Eine Postkarte per Luftpost aus Japan schicken',
})) {
  test('JP postcard · address, stamps, payment and collection · ' + locale, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.clock.setFixedTime(new Date('2026-12-13T10:00:00Z'))
    await page.setViewportSize({ width: 320, height: 780 })
    await page.goto('/' + locale + '/?from=JP&to=CN&kind=card&tab=guide')
    const guide = page.locator('.jp-postcard')
    await expect(guide.locator(':scope > summary')).toContainText(label)
    await expect(guide.locator('a[href="' + actions.availability.url + '"]')).toBeVisible()
    await expect(guide.locator('.jp-sketch')).not.toBeVisible()
    await guide.locator('.jp-after-check > summary').click()
    await expect(guide.locator('li')).toHaveCount(3)
    await expect(guide.locator('.jp-sketch strong[lang=en]')).toHaveText('AIR MAIL')
    await expect(guide.locator('.jp-phrase [lang=ja]')).toContainText('あといくら分')
    await expect(guide.locator('.jp-phrase span')).toHaveCount(locale === 'ja' ? 0 : 1)
    for (const word of ['郵便窓口', '簡易郵便局', '取集予定時刻', '薄いもの']) {
      await expect(guide.locator('bdi[lang=ja]').filter({ hasText: word }).first()).toBeVisible()
    }
    await expect(guide).not.toContainText(/(?:[¥￥]|JPY)\s*\d+|\d+\s*円/)
    await guide.locator(':scope > details:last-child > summary').click()
    for (const source of Object.values({ ...actions, ...references })) {
      await expect(guide.locator('a[href="' + source.url + '"]')).toBeVisible()
    }
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 780 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
        true,
      )
    }
    expect(errors).toEqual([])
  })
}

test('JP guide · keep the route and letter weight when switching to postcard rates', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-13T10:00:00Z'))
  await page.goto('/en/?from=JP&to=DE&kind=letter&unit=kg&w=0.023&tab=guide')
  const guide = page.locator('.jp-postcard')
  await expect(guide.locator('button')).toBeHidden()
  await guide.locator(':scope > summary').click()
  await guide.locator('button').click()
  await expect(page).toHaveURL(/tab=rates/)
  const params = new URL(page.url()).searchParams
  expect(Object.fromEntries(params)).toMatchObject({
    from: 'JP',
    to: 'DE',
    kind: 'card',
    unit: 'kg',
    w: '0.023',
  })
  await expect(page.locator('.amount').first()).toBeVisible()
})

test('JP guide · missing, suspended, surface-only and expired quotes do not lead to a postbox', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-13T10:00:00Z'))
  const route = (to: string, from = 'JP') =>
    page.goto('/en/?from=' + from + '&to=' + to + '&kind=card&tab=guide')
  const guide = page.locator('.jp-postcard')
  const noDrop = async () => {
    await expect(guide.locator('a[href="' + actions.find.url + '"]')).toBeVisible()
    await expect(guide.locator('.jp-after-check, .jp-sketch, .jp-phrase, button')).toHaveCount(0)
  }
  for (const code of ['AQ', 'KP', 'RU', 'FJ']) {
    await route(code)
    await noDrop()
  }
  await page.clock.setFixedTime(
    new Date(Date.parse(audit.origins.JP.recheck + 'T23:59:59.999+09:00') + 1),
  )
  await route('DE')
  await noDrop()
  for (const [from, to] of [
    ['JP', 'JP'],
    ['GB', 'CN'],
  ]) {
    await route(to, from)
    await expect(page.locator('.country-guide')).toBeVisible()
    await expect(guide).toHaveCount(0)
  }
})
