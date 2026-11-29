import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Select, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material'
import { useState, type FormEvent } from 'react'
import { ApiError } from '../api/client'
import { useUserActions, useUsers } from '../api/hooks'
import type { User } from '../api/types'
import { useToast } from '../components/Toast'
import { formatTime } from '../format'

const ASSIGNABLE = ['AUDITOR', 'TECHNICIAN']

function CreateDialog({ onClose }: { onClose: () => void }) {
  const { create } = useUserActions()
  const notify = useToast()
  const [form, setForm] = useState({ username: '', password: '', role: 'TECHNICIAN' })
  const [error, setError] = useState<ApiError | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      await create.mutateAsync(form)
      notify(`User ${form.username} created.`)
      onClose()
    } catch (caught) {
      if (!(caught instanceof ApiError)) throw caught
      setError(caught)
    }
  }
  const fieldError = (name: string) => error?.fields[name]?.join(' ')

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={submit}>
        <DialogTitle>Create user</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && !Object.keys(error.fields).length && <Alert severity="error">{error.message}</Alert>}
            <TextField label="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} error={!!fieldError('username')} helperText={fieldError('username')} required autoFocus />
            <TextField label="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={!!fieldError('password')} helperText={fieldError('password') ?? '12-128 characters, no spaces.'} required />
            <TextField select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} error={!!fieldError('role')} helperText={fieldError('role')}>
              {ASSIGNABLE.map((role) => (
                <MenuItem key={role} value={role}>
                  {role.charAt(0) + role.slice(1).toLowerCase()}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={create.isPending}>
            Create
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

function PasswordDialog({ user, onClose }: { user: User; onClose: () => void }) {
  const { setPassword } = useUserActions()
  const notify = useToast()
  const [password, setValue] = useState('')
  const [error, setError] = useState<ApiError | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      await setPassword.mutateAsync({ id: user.id, password })
      notify(`Password for ${user.username} changed. They must sign in again.`)
      onClose()
    } catch (caught) {
      if (!(caught instanceof ApiError)) throw caught
      setError(caught)
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={submit}>
        <DialogTitle>Set password for {user.username}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && !error.fields.password && <Alert severity="error">{error.message}</Alert>}
            <TextField label="New password" type="password" value={password} onChange={(e) => setValue(e.target.value)} error={!!error?.fields.password} helperText={error?.fields.password?.join(' ') ?? '12-128 characters, no spaces.'} required autoFocus />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={setPassword.isPending}>
            Set password
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export function UsersPage() {
  const { data, isPending, isError } = useUsers()
  const { update } = useUserActions()
  const notify = useToast()
  const [creating, setCreating] = useState(false)
  const [resetting, setResetting] = useState<User | null>(null)

  async function change(user: User, changes: { role?: string; is_active?: boolean }, message: string) {
    try {
      await update.mutateAsync({ id: user.id, ...changes })
      notify(message)
    } catch (caught) {
      notify(caught instanceof ApiError ? caught.message : 'Could not update the user.', 'error')
    }
  }

  if (isPending) return <Typography>Loading users...</Typography>
  if (isError || !data) return <Alert severity="error">Could not load users.</Alert>

  return (
    <Stack spacing={2.5}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
        <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
          Users
        </Typography>
        <Button variant="contained" onClick={() => setCreating(true)}>
          Create user
        </Button>
      </Box>
      <Paper variant="outlined">
        <TableContainer>
          <Table aria-label="Users">
            <TableHead>
              <TableRow>
                <TableCell>Username</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Access</TableCell>
                <TableCell>Last login</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.map((user) => {
                const protectedAdmin = user.role === 'ADMIN'
                return (
                  <TableRow key={user.id} data-testid={`user-row-${user.username}`}>
                    <TableCell>{user.username}</TableCell>
                    <TableCell>
                      {protectedAdmin ? (
                        <Chip label="Admin" size="small" />
                      ) : (
                        <Select
                          size="small"
                          value={user.role}
                          onChange={(e) => void change(user, { role: e.target.value }, `${user.username} is now ${e.target.value.toLowerCase()}.`)}
                          inputProps={{ 'aria-label': `Role for ${user.username}` }}
                        >
                          {ASSIGNABLE.map((role) => (
                            <MenuItem key={role} value={role}>
                              {role.charAt(0) + role.slice(1).toLowerCase()}
                            </MenuItem>
                          ))}
                        </Select>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={user.is_active ? 'Active' : 'Removed'} color={user.is_active ? 'success' : 'default'} />
                    </TableCell>
                    <TableCell>{formatTime(user.last_login)}</TableCell>
                    <TableCell align="right">
                      {protectedAdmin ? (
                        <Typography variant="body2" color="text.secondary">
                          Protected
                        </Typography>
                      ) : (
                        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                          <Button size="small" onClick={() => setResetting(user)}>
                            Set password
                          </Button>
                          <Button
                            size="small"
                            color={user.is_active ? 'error' : 'primary'}
                            onClick={() =>
                              void change(user, { is_active: !user.is_active }, user.is_active ? `Access removed for ${user.username}.` : `Access restored for ${user.username}.`)
                            }
                          >
                            {user.is_active ? 'Remove access' : 'Restore access'}
                          </Button>
                        </Stack>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      {creating && <CreateDialog onClose={() => setCreating(false)} />}
      {resetting && <PasswordDialog user={resetting} onClose={() => setResetting(null)} />}
    </Stack>
  )
}
