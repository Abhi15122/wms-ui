import { cell, expect, freeCodes, loadViaApi, test, uiLogin, uniqueNumber } from './support'
import type { Page } from '@playwright/test'

async function fillLoadForm(page: Page, f: { number: string; barcode?: string; product?: string; quantity?: string; location: string }) {
  await page.getByRole('button', { name: 'Load pallet' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Pallet number').fill(f.number)
  await dialog.getByLabel('Barcode').fill(f.barcode ?? '8901234500099')
  await dialog.getByLabel('Item / product name').fill(f.product ?? 'E2E Widgets')
  await dialog.getByLabel('Quantity').fill(f.quantity ?? '12')
  await dialog.getByRole('combobox', { name: /Destination location/ }).click()
  await page.getByRole('option', { name: f.location, exact: true }).click()
  return dialog
}

test('technician loads a pallet, sees it in the map and details, then unloads it', async ({ page, request, techToken }) => {
  const [code] = await freeCodes(request, techToken)
  const number = uniqueNumber()
  await uiLogin(page, 'technician')

  const dialog = await fillLoadForm(page, { number, location: code })
  await dialog.getByRole('button', { name: 'Load pallet' }).click()

  await expect(page.getByRole('status')).toContainText(`Pallet ${number} stored at ${code}.`)
  await expect(cell(page, code)).toHaveAccessibleName(`${code}, occupied, pallet ${number}`)
  await expect(cell(page, code)).toContainText('Occupied')

  await cell(page, code).click()
  const details = page.getByRole('region', { name: `Details for ${code}` })
  await expect(details).toContainText(number)
  await expect(details).toContainText('8901234500099')
  await expect(details).toContainText('E2E Widgets')
  await expect(details).toContainText('12')

  await details.getByRole('button', { name: 'Unload' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Unload' }).click()
  await expect(page.getByRole('status')).toContainText('removed from stock')
  await expect(cell(page, code)).toHaveAccessibleName(`${code}, free`)
  await expect(cell(page, code)).toContainText('Free')
})

test('loading into a cell someone else just filled shows the occupied error and keeps the dialog open', async ({ page, request, techToken }) => {
  const [code] = await freeCodes(request, techToken)
  await uiLogin(page, 'technician')
  const dialog = await fillLoadForm(page, { number: uniqueNumber(), location: code })
  const holder = await loadViaApi(request, techToken, code) // another session wins the race
  await dialog.getByRole('button', { name: 'Load pallet' }).click()

  await expect(dialog).toContainText(`${code} already holds pallet ${holder.pallet_number}`)
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(cell(page, code)).toHaveAccessibleName(`${code}, occupied, pallet ${holder.pallet_number}`)
})

test('a pallet number already in the warehouse is rejected and names where it is', async ({ page, request, techToken }) => {
  const [first, second] = await freeCodes(request, techToken, 2)
  const existing = await loadViaApi(request, techToken, first)
  await uiLogin(page, 'technician')
  const dialog = await fillLoadForm(page, { number: existing.pallet_number, location: second })
  await dialog.getByRole('button', { name: 'Load pallet' }).click()
  await expect(dialog).toContainText(`Pallet ${existing.pallet_number} is already stored at ${first}`)
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(cell(page, second)).toHaveAccessibleName(`${second}, free`)
})

test('the same barcode on a different pallet is allowed', async ({ page, request, techToken }) => {
  const [first, second] = await freeCodes(request, techToken, 2)
  await loadViaApi(request, techToken, first)
  await uiLogin(page, 'technician')
  const number = uniqueNumber()
  const dialog = await fillLoadForm(page, { number, location: second })
  await dialog.getByRole('button', { name: 'Load pallet' }).click()
  await expect(cell(page, second)).toHaveAccessibleName(`${second}, occupied, pallet ${number}`)
})

test('invalid form values are explained and nothing is sent', async ({ page, request, techToken }) => {
  const [code] = await freeCodes(request, techToken)
  await uiLogin(page, 'technician')
  const dialog = await fillLoadForm(page, { number: uniqueNumber(), quantity: '0', barcode: 'ab', location: code })
  let posted = false
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/api/pallets/')) posted = true })
  await dialog.getByRole('button', { name: 'Load pallet' }).click()
  await expect(dialog).toContainText('Whole number from 1 to 1,000,000.')
  await expect(dialog).toContainText('4-64 letters, digits or hyphens.')
  expect(posted).toBe(false)
})

test('unloading a pallet that was swapped by someone else is refused', async ({ page, request, techToken }) => {
  const [code] = await freeCodes(request, techToken)
  const first = await loadViaApi(request, techToken, code)
  await uiLogin(page, 'technician')
  await cell(page, code).click()
  await page.getByRole('region', { name: `Details for ${code}` }).getByRole('button', { name: 'Unload' }).click()

  // While the confirmation is open, another session replaces the pallet.
  const unload = await request.post(`${process.env.API_BASE_URL || 'http://127.0.0.1:8000'}/api/locations/${code}/unload/`, {
    headers: { Authorization: `Token ${techToken}` }, data: { pallet_id: first.id },
  })
  expect(unload.ok()).toBeTruthy()
  const replacement = await loadViaApi(request, techToken, code)

  await page.getByRole('dialog').getByRole('button', { name: 'Unload' }).click()
  await expect(page.getByRole('dialog')).toContainText(`${code} now holds pallet ${replacement.pallet_number}`)
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: 'Close details' }).click() // the details panel is modal
  await expect(cell(page, code)).toHaveAccessibleName(`${code}, occupied, pallet ${replacement.pallet_number}`)
})

test('A1 is the transfer point and cannot be chosen as a destination', async ({ page, techToken }) => {
  void techToken
  await uiLogin(page, 'technician')
  await expect(page.getByRole('img', { name: 'A1, transfer point' })).toBeVisible()
  await page.getByRole('button', { name: 'Load pallet' }).click()
  await page.getByRole('dialog').getByRole('combobox', { name: /Destination location/ }).click()
  await expect(page.getByRole('option', { name: 'A1', exact: true })).toHaveCount(0)
})
