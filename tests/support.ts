import { expect, test as base, type APIRequestContext, type Page } from '@playwright/test'

export type RoleName = 'admin' | 'auditor' | 'technician'

const API = (process.env.API_BASE_URL || process.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '')

// Credentials come from the environment (EVAL_*), never from the repository.
export function credentials(role: RoleName) {
  const key = role.toUpperCase()
  const username = process.env[`EVAL_${key}_USERNAME`] || `demo_${role}`
  const password = process.env[`EVAL_${key}_PASSWORD`]
  if (!password) throw new Error(`Set EVAL_${key}_PASSWORD before running the tests.`)
  return { username, password }
}

export async function uiLogin(page: Page, role: RoleName) {
  const { username, password } = credentials(role)
  await page.goto('/login')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Warehouse map' })).toBeVisible()
}

export async function apiToken(request: APIRequestContext, role: RoleName): Promise<string> {
  const response = await request.post(`${API}/api/auth/login/`, { data: credentials(role) })
  expect(response.ok(), `API login as ${role}`).toBeTruthy()
  return (await response.json()).token
}

export interface ApiCell {
  code: string
  kind: string
  pallet: { id: number; pallet_number: string } | null
}

export async function api(request: APIRequestContext, token: string, method: 'get' | 'post', path: string, data?: unknown) {
  return request[method](`${API}${path}`, { headers: { Authorization: `Token ${token}` }, data })
}

export async function readMap(request: APIRequestContext, token: string) {
  const response = await api(request, token, 'get', '/api/locations/')
  expect(response.ok()).toBeTruthy()
  return (await response.json()) as { summary: { occupied: number; free: number }; locations: ApiCell[] }
}

let counter = 0
export const uniqueNumber = () => `E2E-${Date.now().toString(36).toUpperCase()}${counter++}`

/** Test pallets all start with E2E-. Remove any left behind, so the suite can run repeatedly. */
export async function cleanupTestPallets(request: APIRequestContext, token: string) {
  const { locations } = await readMap(request, token)
  for (const cell of locations) {
    if (cell.pallet?.pallet_number.startsWith('E2E-')) {
      await api(request, token, 'post', `/api/locations/${cell.code}/unload/`, { pallet_id: cell.pallet.id })
    }
  }
}

export async function freeCodes(request: APIRequestContext, token: string, count = 1): Promise<string[]> {
  const { locations } = await readMap(request, token)
  const free = locations.filter((c) => c.kind === 'STORAGE' && !c.pallet).map((c) => c.code)
  expect(free.length, 'enough free storage locations for the test').toBeGreaterThanOrEqual(count)
  return free.slice(-count) // take from the far end so seeded pallets near the dock are untouched
}

export async function loadViaApi(request: APIRequestContext, token: string, location: string, pallet_number = uniqueNumber()) {
  const response = await api(request, token, 'post', '/api/pallets/', {
    pallet_number, barcode: '8901234500099', product_name: 'E2E Widgets', quantity: 7, location,
  })
  expect(response.status(), `load ${pallet_number} into ${location}`).toBe(201)
  return { id: (await response.json()).pallet.id as number, pallet_number, location }
}

// Every test gets a cleanup pass before and after, driven by the technician account.
export const test = base.extend<{ techToken: string }>({
  techToken: async ({ request }, use) => {
    const token = await apiToken(request, 'technician')
    await cleanupTestPallets(request, token)
    await use(token)
    await cleanupTestPallets(request, token)
  },
})

export { expect }

export const cell = (page: Page, code: string) => page.getByRole('button', { name: new RegExp(`^${code}, `) })
