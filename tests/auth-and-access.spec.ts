import { apiToken, api, credentials, expect, test, uiLogin, type RoleName } from './support'

const NAV: Record<RoleName, { visible: string[]; hidden: string[] }> = {
  admin: { visible: ['Warehouse map', 'Shuttle', 'Dashboard', 'Users'], hidden: [] },
  auditor: { visible: ['Warehouse map', 'Shuttle', 'Dashboard'], hidden: ['Users'] },
  technician: { visible: ['Warehouse map', 'Shuttle'], hidden: ['Dashboard', 'Users'] },
}

for (const role of ['admin', 'auditor', 'technician'] as const) {
  test(`${role} signs in and sees only the navigation for their role`, async ({ page }) => {
    await uiLogin(page, role)
    const nav = page.getByRole('navigation', { name: 'Main' })
    for (const name of NAV[role].visible) await expect(nav.getByRole('link', { name })).toBeVisible()
    for (const name of NAV[role].hidden) await expect(nav.getByRole('link', { name })).toHaveCount(0)
  })
}

test('wrong password shows an error and stays on the login page', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Username').fill(credentials('technician').username)
  await page.getByLabel('Password').fill('definitely-the-wrong-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('Wrong username or password.')).toBeVisible()
  await expect(page).toHaveURL(/\/login$/)
})

test('signed-out visitors are sent to login', async ({ page }) => {
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/login$/)
})

test('technician cannot open admin or auditor pages by URL, and the API refuses too', async ({ page, request }) => {
  await uiLogin(page, 'technician')
  for (const path of ['/users', '/dashboard']) {
    await page.goto(path)
    await expect(page.getByText("You don't have access to this page.")).toBeVisible()
  }
  const token = await apiToken(request, 'technician')
  expect((await api(request, token, 'get', '/api/users/')).status()).toBe(403)
  expect((await api(request, token, 'get', '/api/dashboard/')).status()).toBe(403)
})

test('auditor is read-only in the UI and at the API', async ({ page, request }) => {
  await uiLogin(page, 'auditor')
  await expect(page.getByRole('button', { name: 'Load pallet' })).toHaveCount(0)
  const token = await apiToken(request, 'auditor')
  const response = await api(request, token, 'post', '/api/pallets/', {
    pallet_number: 'E2E-NOPE', barcode: '12345678', product_name: 'x', quantity: 1, location: 'E5',
  })
  expect(response.status()).toBe(403)
})

test('every role can see the shuttle status', async ({ page }) => {
  for (const role of ['admin', 'auditor', 'technician'] as const) {
    await uiLogin(page, role)
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Shuttle' }).click()
    await expect(page.getByText('SH-01')).toBeVisible()
    await expect(page.getByText(/^\d+%$/)).toBeVisible()
    await page.getByRole('button', { name: 'Log out' }).click()
    await expect(page).toHaveURL(/\/login$/)
  }
})
