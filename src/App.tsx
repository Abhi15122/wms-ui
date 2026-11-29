import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ApiError } from './api/client'
import { AuthProvider } from './auth/AuthContext'
import { RequireAuth, RequireRole } from './auth/guards'
import { AppShell } from './components/AppShell'
import { ToastProvider } from './components/Toast'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { MapPage } from './pages/MapPage'
import { ShuttlePage } from './pages/ShuttlePage'
import { UsersPage } from './pages/UsersPage'

const theme = createTheme({
  palette: { primary: { main: '#1a3d6d' }, background: { default: '#f4f6f9' } },
  shape: { borderRadius: 10 },
})

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Client errors (4xx) will not fix themselves, so only retry network and server failures.
      retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
    },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <ToastProvider>
          <BrowserRouter>
            <AuthProvider>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route element={<RequireAuth />}>
                  <Route element={<AppShell />}>
                    <Route index element={<MapPage />} />
                    <Route path="shuttle" element={<ShuttlePage />} />
                    <Route element={<RequireRole roles={['ADMIN', 'AUDITOR']} />}>
                      <Route path="dashboard" element={<DashboardPage />} />
                    </Route>
                    <Route element={<RequireRole roles={['ADMIN']} />}>
                      <Route path="users" element={<UsersPage />} />
                    </Route>
                  </Route>
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </AuthProvider>
          </BrowserRouter>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
