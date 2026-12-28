import { test, expect } from '@playwright/test'
import data from '../packages/ui/detailed-guides.json' with { type: 'json' }

type Step = { zh: string; en: string; local?: string; lang?: string }
type DetailedFixture = {
  code: string
  checked: string
  sections: { id: string; title: string; enTitle: string; steps: Step[]; sources: { label: string; url: string }[] }[]
}
const entries: DetailedFixture[] = data
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T07:00:00Z'))
  await page.setViewportSize({ width: 320, height: 720 })
})

for (const guide of entries) {
  test(
    guide.code + ': international topics, translations, source links and route continuity',
    async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      const to = guide.code === 'CN' ? 'JP' : 'CN'
      const path = '/zh-cn/?from=' + guide.code + '&to=' + to + '&kind=card&w=0.024&unit=kg&tab=guide'
      await page.goto(path)
      const article = page.locator('[data-detailed=' + guide.code + ']')
      await expect(article).toBeVisible()
      await expect(article.locator('time')).toHaveAttribute('datetime', guide.checked)
      const check = article.locator('[data-check-service] > summary')
      if (await check.count()) await check.click()
      await expect(article.locator('[data-mail-topic]')).toHaveCount(guide.sections.length)
      const select = article.getByRole('combobox')
      for (const part of guide.sections) {
        const id = 'mail-' + guide.code + '-' + part.id
        const title = article.locator('#' + id)
        await expect(title).toContainText(part.title)
        await title.click()
        await expect(title).toHaveAttribute('aria-expanded', 'true')
        await expect(article.locator('button[aria-expanded=true]')).toHaveCount(1)
        const body = article.locator('#' + id + '-body')
        await expect(body).toBeVisible()
        await expect(page).toHaveURL(new URL(path + '#' + id, page.url()).href)
        const steps: Step[] = part.steps
        for (const step of steps) {
          await expect(body).toContainText(step.zh)
          if (step.local)
            await expect(
              body
                .locator('p[lang="' + step.lang + '"]')
                .filter({ hasText: step.local })
                .first(),
            ).toBeVisible()
        }
        expect(
          await body.locator('a').evaluateAll((all) => all.map((el) => el.getAttribute('href'))),
        ).toEqual(part.sources.map((s) => s.url))
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
          true,
        )
        await select.selectOption('en')
        await expect(title).toContainText(part.enTitle)
        for (const step of steps) await expect(body).toContainText(step.en)
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
          true,
        )
        await select.selectOption('zh-CN')
      }
      await page.reload()
      await expect(article).toBeVisible()
      if (await check.count()) {
        await expect(article.locator('ol').first()).not.toBeVisible()
        await check.click()
      }
      await expect(article.locator('ol').last()).toBeVisible()
      await page.locator('nav button').first().click()
      await expect(page).toHaveURL(new URL(path.replace('tab=guide', 'tab=rates'), page.url()).href)
      expect(errors).toEqual([])
    },
  )
}
test('no stale steps on unrelated routes; unpriced does not bypass counter check', async ({ page }) => {
  const my = entries.find((g) => g.code === 'MY')!
  const id = 'mail-MY-' + my.sections[0].id
  await page.goto('/en/?from=MY&to=AQ&kind=card&tab=guide#' + id)
  const detail = page.locator('[data-detailed=MY]')
  await expect(detail.locator('details[data-check-service]')).toBeVisible()
  await expect(detail.locator('ol').first()).not.toBeVisible()
  await detail.locator('summary').click()
  await expect(detail.locator('ol').first()).toBeVisible()
  for (const query of [
    'from=MY&to=MY&kind=letter',
    'from=CN&to=HK&kind=card',
    'from=SG&to=DE&kind=printed',
    'from=US&to=AF&kind=card',
  ]) {
    await page.goto('/en/?' + query + '&tab=guide#' + id)
    await expect(page.locator('.country-guide')).toBeVisible()
    await expect(page.locator('[data-detailed]')).toHaveCount(0)
    await expect(page).not.toHaveURL(/#mail-/)
  }
})

test('China printed-papers guide compares bands without enabling international quotes', async ({
  page,
}) => {
  await page.goto('/zh-cn/?from=CN&to=US&kind=letter&tab=guide')
  const article = page.locator('[data-detailed=CN]')
  const counterCheck = article.locator('[data-check-service] > summary')
  if (await counterCheck.count()) await counterCheck.click()
  await article.locator('#mail-CN-printed-air-reference').click()
  const reference = article.locator('#mail-CN-printed-air-reference-body')
  await expect(reference).toContainText('当前收寄和柜台实付待核实')
  await expect(reference).toContainText('¥8.90、¥8.50')
  await expect(reference).toContainText('¥10.00、¥9.60')
  await expect(reference.getByRole('link')).toHaveAttribute(
    'href',
    'https://www.chinapost.com.cn/cn/report/1910/11959-1.htm',
  )
  await page.goto('/zh-cn/?from=CN&to=US&kind=printed&w=31&tab=rates')
  await expect(page.locator('.missing')).toBeVisible()
  await expect(page.locator('.amount,.tariff-reference')).toHaveCount(0)
})

test('Japan letter: goods guidance keeps the letter route; restricted routes do not grant acceptance', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-28T00:00:00Z'))
  const anchor = '#mail-JP-small-packet'
  const path = '/en/?from=JP&to=DE&kind=letter&w=18&unit=g&tab=guide'
  await page.goto(path + anchor)
  const article = page.locator('[data-detailed=JP]')
  const body = article.locator(anchor + '-body')
  await expect(body).toBeVisible()
  await expect(body).toContainText('without a signature or compensation')
  await expect(body).toContainText('31 December 2025')
  await expect(body.getByRole('link', { name: /International Air Packet/ })).toBeVisible()
  await page.locator('nav button').first().click()
  await expect(page).toHaveURL(new URL(path.replace('tab=guide', 'tab=rates'), page.url()).href)
  await expect(page.locator('.amount').first()).toBeVisible()
  await expect(page.locator('[data-detailed]')).toHaveCount(0)

  await page.goto('/en/?from=JP&to=AQ&kind=card&tab=guide' + anchor)
  await expect(article.locator('details[data-check-service] > summary')).toBeVisible()
  await expect(body).not.toBeVisible()
  for (const query of ['to=JP&kind=letter', 'to=KP&kind=card', 'to=DE&kind=printed']) {
    await page.goto('/en/?from=JP&' + query + '&tab=guide' + anchor)
    await expect(page.locator('.country-guide')).toBeVisible()
    await expect(article).toHaveCount(0)
    await expect(page).not.toHaveURL(/#mail-JP-/)
  }
})
