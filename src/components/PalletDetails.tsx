import { Box, Button, Divider, Drawer, IconButton, Stack, Typography, useMediaQuery, useTheme } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import type { Cell, Pallet } from '../api/types'
import { formatTime } from '../format'

interface Props {
  cell: Cell | null
  canOperate: boolean
  onClose: () => void
  onUnload: (pallet: Pallet) => void
  onLoadHere: (code: string) => void
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
      <Typography color="text.secondary">{label}</Typography>
      <Typography sx={{ fontWeight: 600, textAlign: 'right', wordBreak: 'break-word' }}>{value}</Typography>
    </Box>
  )
}

export function PalletDetails({ cell, canOperate, onClose, onUnload, onLoadHere }: Props) {
  const mobile = useMediaQuery(useTheme().breakpoints.down('md'))
  const pallet = cell?.pallet ?? null
  return (
    <Drawer
      anchor={mobile ? 'bottom' : 'right'}
      open={cell !== null}
      onClose={onClose}
      slotProps={{ paper: { sx: { width: mobile ? 'auto' : 380, borderTopLeftRadius: mobile ? 16 : 0, borderTopRightRadius: mobile ? 16 : 0 } } }}
    >
      {cell && (
        <Stack spacing={2} sx={{ p: 2.5 }} role="region" aria-label={`Details for ${cell.code}`}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6" component="h2">
              Location {cell.code}
            </Typography>
            <IconButton aria-label="Close details" onClick={onClose}>
              <CloseIcon />
            </IconButton>
          </Box>
          <Divider />
          {pallet ? (
            <>
              <Stack spacing={1}>
                <Row label="Status" value="Occupied" />
                <Row label="Pallet number" value={pallet.pallet_number} />
                <Row label="Barcode" value={pallet.barcode} />
                <Row label="Product" value={pallet.product_name} />
                <Row label="Quantity" value={pallet.quantity} />
                <Row label="Loaded" value={formatTime(pallet.loaded_at)} />
                <Row label="Loaded by" value={pallet.loaded_by} />
              </Stack>
              {canOperate && (
                <Button variant="contained" color="error" onClick={() => onUnload(pallet)}>
                  Unload
                </Button>
              )}
            </>
          ) : (
            <>
              <Typography>This location is free.</Typography>
              {canOperate && (
                <Button variant="contained" onClick={() => onLoadHere(cell.code)}>
                  Load here
                </Button>
              )}
            </>
          )}
        </Stack>
      )}
    </Drawer>
  )
}
