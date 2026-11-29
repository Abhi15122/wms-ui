import { apiToken, cell, credentials, expect, freeCodes, loadViaApi, readMap, test, uiLogin } from './support'

test('a change made in another session appears within 5 seconds', async ({ browser, request, techToken }) => {
  const [code] = await freeCodes(request, techToken)
  const watcher = await (await browser.newContext()).newPage()
  await uiLogin(watcher, 'auditor')
  await expect(cell(watcher, code)).toHaveAccessibleName(`${code}, free`)

  const start = Date.now()
  const pallet = await loadViaApi(request, techToken, code)
  await expect(cell(watcher, code)).toHaveAccessibleName(`${code}, occupied, pallet ${pallet.pallet_number}`, { timeout: 5000 })
  expect(Date.now() - start).toBeLessThan(5000)
  await watcher.context().close()
})

test('dashboard counts match the map and the last chart day is live', async ({ page, request, techToken }) => {
  const [code] = await freeCodes(request, techToken)
  await loadViaApi(request, techToken, code)
  const { summary } = await readMap(request, techToken)

  await uiLogin(page, 'auditor')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.getByRole('heading', { name: 'Auditor dashboard' })).toBeVisible()
  await expect(page.getByText('Occupied', { exact: true }).locator('xpath=following-sibling::*[1]')).toHaveText(String(summary.occupied))
  await expect(page.getByText('Free', { exact: true }).first().locator('xpath=following-sibling::*[1]')).toHaveText(String(summary.free))

  await page.getByLabel('Show as table').check()
  const rows = page.getByRole('table', { name: 'Occupancy by day' }).getByRole('row')
  await expect(rows).toHaveCount(8) // header + 7 days
  await expect(rows.last().getByRole('cell').nth(1)).toHaveText(String(summary.occupied))
  await expect(page.getByText(/end of each day/)).toBeVisible()
})

test('admin creates a user, they can sign in, then admin removes their access', async ({ browser, page }) => {
  const username = `e2e_user_${Date.now().toString(36)}`
  const password = 'e2e-password-12345'
  await uiLogin(page, 'admin')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Users' }).click()
  await page.getByRole('button', { name: 'Create user' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Username').fill(username)
  await dialog.getByLabel('Password').fill(password)
  await dialog.getByRole('button', { name: 'Create' }).click()
  const row = page.getByTestId(`user-row-${username}`)
  await expect(row).toContainText('Active')

  const other = await (await browser.newContext()).newPage()
  await other.goto('/login')
  await other.getByLabel('Username').fill(username)
  await other.getByLabel('Password').fill(password)
  await other.getByRole('button', { name: 'Sign in' }).click()
  await expect(other.getByRole('heading', { name: 'Warehouse map' })).toBeVisible()

  await row.getByRole('button', { name: 'Remove access' }).click()
  await expect(row).toContainText('Removed')

  // The signed-in session is cut off by the next poll, and a fresh login is refused.
  await expect(other.getByLabel('Username')).toBeVisible({ timeout: 40_000 })
  await other.getByLabel('Username').fill(username)
  await other.getByLabel('Password').fill(password)
  await other.getByRole('button', { name: 'Sign in' }).click()
  await expect(other.getByText('Wrong username or password.')).toBeVisible()
  await other.context().close()
})

test('admin cannot change the demo admin account', async ({ request }) => {
  const token = await apiToken(request, 'admin')
  const users = await (await request.get(`${process.env.API_BASE_URL || 'http://127.0.0.1:8000'}/api/users/`, { headers: { Authorization: `Token ${token}` } })).json()
  const self = users.find((u: { username: string }) => u.username === credentials('admin').username)
  const response = await request.patch(`${process.env.API_BASE_URL || 'http://127.0.0.1:8000'}/api/users/${self.id}/`, {
    headers: { Authorization: `Token ${token}` }, data: { is_active: false },
  })
  expect(response.status()).toBe(400)
  expect((await response.json()).error.code).toBe('ADMIN_PROTECTED')
})
