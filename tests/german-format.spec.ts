import { test, expect } from '@playwright/test'

test('German document letters select Midi or Groß by measured size at the 2027 cutover', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-31T23:00:00Z'))
  await page.goto('/en/?from=DE&to=CN&kind=letter&w=20&mm=150,150,20')
  const row = page.locator('.row').first(),
    editor = page.locator('.de-letter-size')
  await expect(row).toContainText('Midibrief')
  await expect(row).toContainText('3.80')
  await editor.locator('summary').click()
  await editor.getByRole('spinbutton').nth(2).fill('')
  await expect(page.getByRole('status')).toContainText('positive length, width and thickness')
  await editor.getByRole('spinbutton').nth(2).fill('21')
  await expect(row).toContainText('Großbrief')
  await expect(row).toContainText('6.80')
  await editor.getByRole('spinbutton').nth(2).fill('31')
  await expect(page.locator('.results .row')).toHaveCount(0)
  await editor.getByRole('button', { name: 'Clear measurements' }).click()
  await expect(row).toContainText('Standardbrief')
})
