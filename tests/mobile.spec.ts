import { cell, expect, freeCodes, test, uiLogin, uniqueNumber } from './support'

test.use({ viewport: { width: 375, height: 812 } })

test('on a phone-sized screen a technician can load and unload with no sideways scrolling', async ({ page, request, techToken }) => {
  const [code] = await freeCodes(request, techToken)
  const number = uniqueNumber()
  await uiLogin(page, 'technician')

  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
  expect(await fits()).toBe(true)

  await cell(page, code).click() // free cell: "Load here" from the bottom sheet
  await page.getByRole('region', { name: `Details for ${code}` }).getByRole('button', { name: 'Load here' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Pallet number').fill(number)
  await dialog.getByLabel('Barcode').fill('8901234500099')
  await dialog.getByLabel('Item / product name').fill('Phone Test Item')
  await dialog.getByLabel('Quantity').fill('3')
  await dialog.getByRole('button', { name: 'Load pallet' }).click()

  await expect(cell(page, code)).toHaveAccessibleName(`${code}, occupied, pallet ${number}`)
  expect(await fits()).toBe(true)

  await cell(page, code).click()
  await page.getByRole('region', { name: `Details for ${code}` }).getByRole('button', { name: 'Unload' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Unload' }).click()
  await expect(cell(page, code)).toHaveAccessibleName(`${code}, free`)
})

test('the mobile menu opens and reaches the shuttle page', async ({ page }) => {
  await uiLogin(page, 'technician')
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Shuttle' }).click()
  await expect(page.getByText('SH-01')).toBeVisible()
})
