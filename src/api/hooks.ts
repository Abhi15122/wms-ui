import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type { Dashboard, LoadInput, MapData, Shuttle, StockResult, User } from './types'

// The map polls every 3 s, inside the brief's 5 s limit. Paused while the tab is hidden.
export const MAP_POLL_MS = 3000

export function useLocations() {
  return useQuery({
    queryKey: ['locations'],
    queryFn: () => api<MapData>('/api/locations/'),
    refetchInterval: MAP_POLL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  })
}

export function useShuttle() {
  return useQuery({
    queryKey: ['shuttle'],
    queryFn: () => api<Shuttle>('/api/shuttle/'),
    refetchInterval: 10_000,
  })
}

export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api<Dashboard>('/api/dashboard/'),
    refetchInterval: 10_000,
  })
}

function useStockMutation<T>(fn: (input: T) => Promise<StockResult>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSettled: () => {
      // Success or failure, the map may have changed (e.g. a 409 means someone else got there first).
      void client.invalidateQueries({ queryKey: ['locations'] })
      void client.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useLoad() {
  return useStockMutation((input: LoadInput) => api<StockResult>('/api/pallets/', { method: 'POST', body: input }))
}

export function useUnload() {
  return useStockMutation((input: { code: string; palletId: number }) =>
    api<StockResult>(`/api/locations/${input.code}/unload/`, { method: 'POST', body: { pallet_id: input.palletId } }),
  )
}

export function useUsers() {
  return useQuery({ queryKey: ['users'], queryFn: () => api<User[]>('/api/users/') })
}

export function useUserActions() {
  const client = useQueryClient()
  const refresh = () => client.invalidateQueries({ queryKey: ['users'] })
  return {
    create: useMutation({
      mutationFn: (body: { username: string; password: string; role: string }) =>
        api<User>('/api/users/', { method: 'POST', body }),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: (input: { id: number; role?: string; is_active?: boolean }) => {
        const { id, ...body } = input
        return api<User>(`/api/users/${id}/`, { method: 'PATCH', body })
      },
      onSuccess: refresh,
    }),
    setPassword: useMutation({
      mutationFn: (input: { id: number; password: string }) =>
        api<void>(`/api/users/${input.id}/set-password/`, { method: 'POST', body: { password: input.password } }),
    }),
  }
}
