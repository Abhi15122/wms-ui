export type Role = 'ADMIN' | 'AUDITOR' | 'TECHNICIAN'

export interface User {
  id: number
  username: string
  role: Role
  is_active: boolean
  last_login: string | null
  date_joined: string
}

export interface Pallet {
  id: number
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number
  location: string
  loaded_at: string
  loaded_by: string
  unloaded_at: string | null
  unloaded_by: string | null
  in_stock: boolean
}

export interface Cell {
  code: string
  row: number
  column: string
  kind: 'TRANSFER' | 'STORAGE'
  pallet: Pallet | null // null means free (or the transfer point)
}

export interface Summary {
  storage_total: number
  occupied: number
  free: number
}

export interface MapData {
  server_time: string
  summary: Summary
  locations: Cell[]
}

export interface HistoryPoint {
  date: string
  occupied: number
  free: number
}

export interface Activity {
  at: string
  kind: 'LOAD' | 'UNLOAD'
  pallet_number: string
  location: string
  user: string
}

export interface Dashboard {
  summary: Summary & { utilization_pct: number }
  history: HistoryPoint[]
  history_definition: string
  recent_activity: Activity[]
  active_pallets: Pallet[]
}

export interface Shuttle {
  identifier: string | null
  status: string | null
  battery_pct: number | null
  updated_at: string | null
}

export interface LoadInput {
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number
  location: string
}

export interface StockResult {
  pallet: Pallet
  summary: Summary
}
