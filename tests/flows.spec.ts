import { test, expect } from '@playwright/test'
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T09:00:00Z'))
})
test('rate boundaries, details, switching languages and route reversal', async ({ page }) => {
  await page.goto('/zh-cn/')
  await expect(page.locator('.row')).toHaveCount(3)
  await page.waitForURL(/from=JP/)
  await page.getByRole('spinbutton').fill('26')
  await page.getByRole('button', { name: '挂号', exact: true }).click()
  await expect(page.locator('.row')).toHaveCount(1)
  await page.locator('.row').click()
  await expect(page.locator('.details')).toContainText('460')
  await expect(page.locator('.amount')).toContainText('680')
  await page.getByLabel('语言').selectOption('en')
  await page.waitForURL(/en.*w=26/)
  await expect(page.locator('.amount').last()).toContainText('680')
  await page.getByLabel('Swap route').click()
  await expect(page.locator('.amount').first()).toContainText('1.80')
  await page.getByRole('button', { name: 'Rate table' }).click()
  await expect(page.locator('tbody tr')).toHaveCount(4)
})
test('search, postcard and estimate', async ({ page }) => {
  await page.goto('/en/')
  await page.waitForURL(/from=JP/)
  await page.locator('.country').last().click()
  await page.getByPlaceholder('Country, region or code').last().fill('riben')
  await page.getByRole('dialog').getByRole('button', { name: /Japan/ }).click()
  await expect(page.locator('.row')).toHaveCount(4)
  await page.locator('.type select').selectOption('card')
  await expect(page.locator('.amount').first()).toContainText('85')
  await page.locator('nav button').last().click()
  await page.locator('.apply').click()
  await expect(page.getByRole('spinbutton')).toHaveValue('15')
})
for (const lang of ['zh-cn', 'zh-tw', 'en', 'de', 'ja']) {
  test(lang + ' 320px and desktop', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/' + lang + '/')
    await page.waitForURL(/from=JP/)
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 750 })
      await page.locator('.row').last().click()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
    }
    expect(errors).toEqual([])
  })
}

test('exact code wins over name fragments and unknown routes stay unpriced', async ({ page }) => {
  await page.goto('/en/')
  await page.waitForURL(/from=JP/)
  await page.locator('.country').first().click()
  await page.keyboard.type('IN')
  await page.keyboard.press('Enter')
  await expect(page.locator('.country').first()).toContainText('India')
  // IN → DE has published 20 g rates. Use a station-only destination for the
  // unsupported case, not a live route that was added after the test was written.
  await expect(page.locator('.amount')).toHaveText(['₹25.00', '₹30.00'])
  await page.goto('/en/?from=IN&to=AQ&kind=letter&w=20')
  await expect(page.locator('.country').last()).toContainText('Antarctica')
  await expect(page.locator('.missing')).toContainText('No rates')
  await expect(page.locator('.amount')).toHaveCount(0)
})

test('on-site address layout, privacy and destination change', async ({ page }) => {
  await page.goto('/zh-cn/?from=JP&to=CN&kind=card&tab=rates')
  await page.getByRole('button', { name: /地址格式/ }).click()
  await page.getByLabel('收件人').fill('测试收件人')
  await page.getByLabel('街道、门牌及房号').fill('测试路一号')
  await page.getByLabel('邮政编码').fill('123')
  await expect(page.getByRole('button', { name: '打印', exact: true })).toBeDisabled()
  await page.getByLabel('邮政编码').fill('100000')
  await expect(page.locator('.recipient')).toContainText('CHINA')
  await expect(page.locator('.recipient')).toContainText('测试路一号')
  expect(decodeURI(page.url())).not.toContain('测试')
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('100000')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.print-area')).toBeVisible()
  await expect(page.locator('nav')).toBeHidden()
})
test('reduced motion, cross-zone calculation and collapsed sources', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/en/?from=TW&to=US&kind=letter&w=20')
  await expect(page.locator('.amount').first()).toContainText('28')
  expect(
    await page
      .locator('.amount')
      .first()
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe('none')
  await page.locator('nav button').nth(1).click()
  await expect(page.locator('.country-guide > details a:visible')).toHaveCount(0)
})
test('route, price, navigation and theme effects follow the current selection', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/en/?from=JP&to=DE&kind=letter&w=20')
  await page.waitForSelector('astro-island:not([ssr])')
  await page.locator('.swap').evaluate((b) => {
    for (let i = 0; i < 3; i++) (b as HTMLButtonElement).click()
  })
  await expect(page.locator('.country').first()).toContainText('Germany')
  await expect(page.locator('.amount').first()).toHaveCSS('animation-name', 'price-in')
  await page.locator('.filters button').nth(2).click()
  await expect(page.locator('.filters button[aria-pressed=true] .marker')).toBeVisible()
  await page.locator('.settings button.icon').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', /light|dark/)
  await page.waitForFunction(() => !!localStorage.getItem('theme'))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('.swap').click()
  expect(await page.locator('.route').evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(
    0,
  )
})
test('installed offline shell supports deep links, FX and weight changes', async ({ page, context }) => {
  await page.goto('/en/?from=JP&to=DE&kind=letter&w=20')
  await page.locator('.currency select').selectOption('USD')
  await expect(page.locator('.amount small').first()).toContainText('USD')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.amount small').first()).toContainText('USD')
  await page.getByRole('spinbutton').fill('26')
  await expect(page.locator('.amount').last()).toContainText('680')
  await context.setOffline(false)
})
test('conversion only fetches the generic daily table after selection', async ({ page }) => {
  const requests: string[] = []
  await page.route('https://api.frankfurter.dev/**', (route) => {
    requests.push(route.request().url())
    return route.fulfill({ json: [{ base: 'EUR', quote: 'USD', date: '2026-12-13', rate: 2 }] })
  })
  await page.goto('/en/?from=DE&to=JP&w=20')
  await page.waitForSelector('astro-island:not([ssr])')
  expect(requests).toEqual([])
  await page.locator('.currency select').selectOption('USD')
  await expect(page.locator('.amount small').first()).toContainText('2.50')
  await page.reload()
  await expect(page.locator('.amount small').first()).toContainText('2.50')
  expect(requests).toEqual(['https://api.frankfurter.dev/v2/rates'])
})

test('weights survive sharing, reload, language changes and locally saved routes', async ({ page }) => {
  await page.goto('/en/')
  await page.waitForURL(/from=JP/)
  const weight = page.getByRole('spinbutton')
  for (const [input, price] of [
    ['1e2', '880'],
    ['1e+2', '880'],
    ['25.0000001', '680'],
    ['25.00000000001', '680'],
  ]) {
    await weight.fill(input)
    await expect(page.locator('.amount').last()).toContainText(price)
    await page.waitForURL((url) => url.searchParams.get('w') === input)
    const shared = page.url()
    await page.reload()
    await expect(weight).toHaveValue(input)
    await expect(page.locator('.amount').last()).toContainText(price)
    await page.locator('.lang select').selectOption('ja')
    await expect(weight).toHaveValue(input)
    await expect(page.locator('.amount').last()).toContainText(price)
    await page.goto('/en/')
    await expect(weight).toHaveValue(input)
    await expect(page.locator('.amount').last()).toContainText(price)
    await page.goto(shared)
    await expect(weight).toHaveValue(input)
    await expect(page.locator('.amount').last()).toContainText(price)
  }
  await page.goto('/en/?from=JP&to=DE&w=.05&unit=kg')
  await expect(weight).toHaveValue('.05')
  await expect(page.locator('.amount').last()).toContainText('680')
  await weight.fill('')
  await expect(page.locator('tbody tr')).toHaveCount(7)
  await page.reload()
  await expect(page.locator('tbody tr')).toHaveCount(7)
})

test('invalid shared weights never fall back to a 20 g quote', async ({ page }) => {
  await page.goto('/en/?from=JP&to=DE&unit=g')
  await page.waitForURL(/w=20/)
  await expect(page.locator('.amount').last()).toContainText('600')
  for (const input of ['0x14', '1e999', 'NaN', '-10', '0']) {
    await page.goto('/en/?from=JP&to=DE&w=' + input + '&unit=g')
    await expect(page.locator('.missing')).toContainText('Enter a valid weight')
    await expect(page.locator('.amount')).toHaveCount(0)
  }
  await page.getByRole('spinbutton').fill('26')
  await expect(page.locator('.amount').last()).toContainText('680')
})

test('suspended Royal Mail routes point to the incident bulletin instead of a price', async ({
  page,
}) => {
  await page.goto('/en/?from=GB&to=IR&kind=letter&w=20&unit=g')
  await expect(page.locator('.missing')).toContainText('Service suspended')
  await expect(page.locator('.amount')).toHaveCount(0)
  await expect(page.locator('.missing a[href*=international-incident-bulletin]')).toHaveAttribute(
    'href',
    'https://www.royalmail.com/international-incident-bulletin',
  )
  await page.locator('.type select').selectOption('card')
  await expect(page.locator('.missing')).toContainText('Service suspended')
  await expect(page.locator('.amount')).toHaveCount(0)
})
test('missing bands keep the remaining price in its own service column', async ({ page }) => {
  await page.goto('/en/?from=PT&to=US&kind=letter&w=')
  const last = page.locator('tbody tr').last()
  await expect(last.locator('td')).toHaveText(['—', /9\.00/])
  await page.locator('.filters button').nth(2).click()
  await expect(last.locator('td')).toHaveText([/9\.00/])
})

test('shared weights require a recognized unit before pricing', async ({ page }) => {
  for (const unit of ['stone', '']) {
    await page.goto('/en/?from=JP&to=DE&w=26&unit=' + unit)
    await expect(page.locator('.missing')).toContainText('Enter a valid weight')
    await expect(page.locator('.amount')).toHaveCount(0)
    await page.reload()
    await expect(page.locator('.weight select')).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByRole('spinbutton')).toHaveValue('26')
    await page.locator('.weight select').selectOption('g')
    await expect(page.locator('.amount').last()).toContainText('680')
  }
  await page.goto('/en/?from=JP&to=DE&unit=kg')
  await page.waitForURL(/w=20&unit=g/)
  await expect(page.locator('.amount').last()).toContainText('600')
  await page.goto('/en/?from=JP&to=DE&w=26')
  await page.waitForURL(/w=26&unit=g/)
  await expect(page.locator('.amount').last()).toContainText('680')
})

test('Czech Post distinguishes a Cuba suspension from an unknown rate', async ({ page }) => {
  await page.goto('/en/?from=CZ&to=CU&kind=letter&w=20&unit=g')
  for (const kind of ['letter', 'card']) {
    await page.locator('.type select').selectOption(kind)
    await expect(page.locator('.missing')).toContainText('Service suspended')
    await expect(page.locator('.amount')).toHaveCount(0)
    await expect(page.locator('.missing a[href*=dulezite-informace]')).toHaveText('Service notice')
    await expect(page.locator('.missing a[href*=dulezite-informace]')).toHaveAttribute(
      'href',
      'https://www.ceskaposta.cz/en/sluzby/zasilky-zahranici/dulezite-informace',
    )
  }
})
