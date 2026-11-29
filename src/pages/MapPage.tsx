import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Paper, Stack, Typography,
} from '@mui/material'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ApiError } from '../api/client'
import { useLocations, useUnload } from '../api/hooks'
import type { Pallet } from '../api/types'
import { canOperate, useAuth } from '../auth/AuthContext'
import { LoadDialog } from '../components/LoadDialog'
import { PalletDetails } from '../components/PalletDetails'
import { useToast } from '../components/Toast'
import { Legend, WarehouseGrid } from '../components/WarehouseGrid'
import { formatClock } from '../format'

export function MapPage() {
  const { user } = useAuth()
  const map = useLocations()
  const unload = useUnload()
  const notify = useToast()
  const [selected, setSelected] = useState<string | null>(null)
  const [loadFor, setLoadFor] = useState<{ location?: string } | null>(null)
  const [confirm, setConfirm] = useState<Pallet | null>(null)
  const [unloadError, setUnloadError] = useState<string | null>(null)
  const [flashing, setFlashing] = useState<Set<string>>(new Set())
  const previous = useRef<Map<string, number | null>>(new Map())

  const cells = map.data?.locations
  const operator = user ? canOperate(user.role) : false

  // Flash cells whose pallet changed since the last poll, so changes made by others are noticeable.
  useEffect(() => {
    if (!cells) return
    const next = new Map(cells.map((cell) => [cell.code, cell.pallet?.id ?? null]))
    if (previous.current.size > 0) {
      const changed = cells.filter((cell) => previous.current.get(cell.code) !== next.get(cell.code)).map((cell) => cell.code)
      if (changed.length > 0) {
        setFlashing(new Set(changed))
        const timer = setTimeout(() => setFlashing(new Set()), 1800)
        previous.current = next
        return () => clearTimeout(timer)
      }
    }
    previous.current = next
  }, [cells])

  const freeCodes = useMemo(
    () => (cells ?? []).filter((cell) => cell.kind === 'STORAGE' && !cell.pallet).map((cell) => cell.code),
    [cells],
  )
  const selectedCell = cells?.find((cell) => cell.code === selected) ?? null

  async function doUnload() {
    if (!confirm) return
    setUnloadError(null)
    try {
      const result = await unload.mutateAsync({ code: confirm.location, palletId: confirm.id })
      notify(`Pallet ${result.pallet.pallet_number} returned to A1 and removed from stock.`)
      setConfirm(null)
      setSelected(null)
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      setUnloadError(error.message)
    }
  }

  if (map.isPending) return <Typography>Loading warehouse...</Typography>
  if (!map.data || !cells) {
    return <Alert severity="error">{map.error instanceof ApiError ? map.error.message : 'Could not load the warehouse.'}</Alert>
  }
  const { summary } = map.data

  return (
    <Stack spacing={2.5}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
        <Box>
          <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
            Warehouse map
          </Typography>
          <Typography color="text.secondary" aria-live="polite">
            {summary.occupied} occupied · {summary.free} free of {summary.storage_total} storage locations
          </Typography>
        </Box>
        {operator && (
          <Button variant="contained" size="large" onClick={() => setLoadFor({})} disabled={freeCodes.length === 0}>
            {freeCodes.length === 0 ? 'Warehouse full' : 'Load pallet'}
          </Button>
        )}
      </Box>

      {map.isError && (
        <Alert severity="warning">
          Connection lost. Showing the last known state from {formatClock(new Date(map.dataUpdatedAt))}. Retrying...
        </Alert>
      )}

      <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 3 }, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2.5 }}>
        <WarehouseGrid cells={cells} selected={selected} flashing={flashing} onSelect={setSelected} />
        <Legend />
        <Typography variant="caption" color="text.secondary">
          Last updated {formatClock(new Date(map.dataUpdatedAt))}. Refreshes every few seconds.
        </Typography>
      </Paper>

      <PalletDetails
        cell={selectedCell}
        canOperate={operator}
        onClose={() => setSelected(null)}
        onUnload={(pallet) => {
          setUnloadError(null)
          setConfirm(pallet)
        }}
        onLoadHere={(code) => {
          setSelected(null)
          setLoadFor({ location: code })
        }}
      />

      {loadFor && (
        <LoadDialog open freeCodes={freeCodes} initialLocation={loadFor.location} onClose={() => setLoadFor(null)} />
      )}

      <Dialog open={confirm !== null} onClose={() => (unload.isPending ? undefined : setConfirm(null))}>
        <DialogTitle>Unload pallet?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Unload {confirm?.pallet_number} from {confirm?.location}? The shuttle returns it to A1 and it leaves warehouse stock.
          </DialogContentText>
          {unloadError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {unloadError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(null)} disabled={unload.isPending}>
            Cancel
          </Button>
          <Button color="error" variant="contained" onClick={() => void doUnload()} disabled={unload.isPending}>
            {unload.isPending ? 'Unloading...' : 'Unload'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
