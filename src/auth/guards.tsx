import { Alert, Box, CircularProgress } from '@mui/material'
import { Navigate, Outlet } from 'react-router-dom'
import type { Role } from '../api/types'
import { useAuth } from './AuthContext'

export function RequireAuth() {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <CircularProgress aria-label="Loading" />
      </Box>
    )
  }
  return user ? <Outlet /> : <Navigate to="/login" replace />
}

// The API enforces the same rules. This only decides what the UI shows.
export function RequireRole({ roles }: { roles: Role[] }) {
  const { user } = useAuth()
  if (!user || !roles.includes(user.role)) {
    return (
      <Alert severity="warning" sx={{ m: 2 }}>
        You don't have access to this page.
      </Alert>
    )
  }
  return <Outlet />
}
