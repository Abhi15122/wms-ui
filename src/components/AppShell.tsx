import MenuIcon from '@mui/icons-material/Menu'
import {
  AppBar, Box, Button, Chip, Container, Drawer, IconButton, List, ListItemButton, ListItemText, Toolbar,
  Typography, useMediaQuery, useTheme,
} from '@mui/material'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import type { Role } from '../api/types'
import { useAuth } from '../auth/AuthContext'

const LINKS: { to: string; label: string; roles: Role[] }[] = [
  { to: '/', label: 'Warehouse map', roles: ['ADMIN', 'AUDITOR', 'TECHNICIAN'] },
  { to: '/shuttle', label: 'Shuttle', roles: ['ADMIN', 'AUDITOR', 'TECHNICIAN'] },
  { to: '/dashboard', label: 'Dashboard', roles: ['ADMIN', 'AUDITOR'] },
  { to: '/users', label: 'Users', roles: ['ADMIN'] },
]

export function AppShell() {
  const { user, logout } = useAuth()
  const mobile = useMediaQuery(useTheme().breakpoints.down('md'))
  const [menuOpen, setMenuOpen] = useState(false)
  if (!user) return null
  const links = LINKS.filter((link) => link.roles.includes(user.role))

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="sticky" color="primary" elevation={1}>
        <Toolbar sx={{ gap: 1 }}>
          {mobile && (
            <IconButton color="inherit" aria-label="Open menu" edge="start" onClick={() => setMenuOpen(true)}>
              <MenuIcon />
            </IconButton>
          )}
          <Typography variant="h6" component="h1" sx={{ flexGrow: mobile ? 1 : 0, mr: 2, fontWeight: 700 }}>
            WMS
          </Typography>
          {!mobile && (
            <Box component="nav" aria-label="Main" sx={{ display: 'flex', gap: 0.5, flexGrow: 1 }}>
              {links.map((link) => (
                <Button
                  key={link.to}
                  component={NavLink}
                  to={link.to}
                  end={link.to === '/'}
                  color="inherit"
                  sx={{ '&.active': { bgcolor: 'rgba(255,255,255,0.18)' } }}
                >
                  {link.label}
                </Button>
              ))}
            </Box>
          )}
          <Chip label={mobile ? user.role.toLowerCase() : `${user.username} · ${user.role.toLowerCase()}`} title={user.username} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.9)', fontWeight: 600 }} />
          <Button color="inherit" onClick={() => void logout()}>
            Log out
          </Button>
        </Toolbar>
      </AppBar>
      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)}>
        <List component="nav" aria-label="Main" sx={{ width: 240 }}>
          {links.map((link) => (
            <ListItemButton key={link.to} component={NavLink} to={link.to} end={link.to === '/'} onClick={() => setMenuOpen(false)}>
              <ListItemText primary={link.label} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
      <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 3 } }}>
        <Outlet />
      </Container>
    </Box>
  )
}
