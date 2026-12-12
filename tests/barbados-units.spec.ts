import { expect, test } from '@playwright/test'

for (const width of [390, 1280]) {
  test(`Barbados kg and g agree at exact boundaries, not inside unpublished gaps (${width}px)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.clock.setFixedTime(new Date('2026-12-13T09:00:00Z'))
    await page.goto('/en/?from=BB&to=BB&kind=letter&w=20&unit=g')
    const amt = page.locator('.row .amount')
    await expect(amt).toContainText('0.65')
    const input = page.getByRole('spinbutton'),
      sel = page.locator('.weight select')
    for (const [unit, weight, price] of [
      ['kg', '0.5001', '8.55'],
      ['kg', '0.500099999', ''],
      ['kg', '0.500000001', ''],
      ['kg', '5.001e-1', '8.55'],
      ['kg', '0.50010', '8.55'],
      ['kg', '0.5', '5.05'],
      ['kg', '1', '8.55'],
      ['kg', '1.5', '13.50'],
      ['kg', '0.0201', '1.40'],
      ['kg', '0.0001', '0.65'],
      ['oz', '1', '1.40'],
      ['lb', '1', '5.05'],
      ['g', '500.1', '8.55'],
      ['g', '500.099999', ''],
      ['g', '500.09999999999997', ''],
    ]) {
      await sel.selectOption(unit)
      await input.fill(weight)
      await expect(input).toHaveValue(weight)
      await expect(page).toHaveURL(
        (url) => url.searchParams.get('w') === weight && url.searchParams.get('unit') === unit,
      )
      if (price) await expect(amt).toContainText(price)
      else {
        await expect(page.locator('.missing')).toBeVisible()
        await expect(amt).toHaveCount(0)
      }
      if (weight === '0.5001') {
        await page.reload()
        await expect(sel).toHaveValue('kg')
        await expect(input).toHaveValue(weight)
        await expect(amt).toContainText(price)
      }
    }
  })
}

test('invalid and extreme shared kg inputs do not become a rate or a tier table', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T09:00:00Z'))
  for (const weight of [
    '1e',
    '5..0',
    '2e0e-2',
    'abc',
    '0x01',
    '-0.5',
    '0',
    '1e-400',
    '2.001',
    '1e+308',
    '1e+309',
  ]) {
    await page.goto('/en/?from=BB&to=BB&kind=letter&w=' + encodeURIComponent(weight) + '&unit=kg')
    await expect(page.locator('.weight select')).toHaveValue('kg')
    await expect(page.locator('.missing')).toBeVisible()
    await expect(page.locator('.row,.scroll table')).toHaveCount(0)
  }
})
