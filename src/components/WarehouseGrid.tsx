import { Box, ButtonBase, Typography } from '@mui/material'
import { keyframes } from '@emotion/react'
import type { Cell } from '../api/types'

export const COLUMNS = ['A', 'B', 'C', 'D', 'E']
// Row 1 sits at the bottom, like a floor plan with the dock at the front-left. Reverse this list to flip it.
export const ROWS_TOP_TO_BOTTOM = [5, 4, 3, 2, 1]

const flash = keyframes`
  from { box-shadow: 0 0 0 6px rgba(25, 118, 210, 0.55); }
  to { box-shadow: 0 0 0 0 rgba(25, 118, 210, 0); }
`

const STYLES = {
  free: { bg: '#e8f5e9', border: '#2e7d32', text: '#1b5e20' },
  occupied: { bg: '#ffebee', border: '#c62828', text: '#b71c1c' },
  transfer: { bg: '#eceff1', border: '#455a64', text: '#37474f' },
}

interface Props {
  cells: Cell[]
  selected: string | null
  flashing: Set<string>
  onSelect: (code: string) => void
}

function CellView({ cell, selected, flashing, onSelect }: { cell: Cell; selected: boolean; flashing: boolean; onSelect: () => void }) {
  const isTransfer = cell.kind === 'TRANSFER'
  const state = isTransfer ? 'transfer' : cell.pallet ? 'occupied' : 'free'
  const style = STYLES[state]
  const label = isTransfer ? 'Transfer point' : cell.pallet ? 'Occupied' : 'Free'
  const sx = {
    aspectRatio: '1 / 1',
    width: '100%',
    minWidth: 48,
    flexDirection: 'column',
    gap: 0.25,
    borderRadius: 1.5,
    bgcolor: style.bg,
    color: style.text,
    border: `2px ${isTransfer ? 'dashed' : 'solid'} ${style.border}`,
    outline: selected ? `3px solid ${style.border}` : 'none',
    outlineOffset: 2,
    animation: flashing ? `${flash} 1.6s ease-out` : 'none',
    p: 0.5,
    textAlign: 'center',
    overflow: 'hidden',
  } as const

  const content = (
    <>
      <Typography component="span" sx={{ fontWeight: 800, fontSize: { xs: 15, sm: 18 }, lineHeight: 1.1 }}>
        {cell.code}
      </Typography>
      <Typography component="span" sx={{ fontWeight: 600, fontSize: { xs: 10, sm: 12 }, lineHeight: 1.1 }}>
        {label}
      </Typography>
      {cell.pallet && (
        <Typography component="span" sx={{ fontSize: { xs: 9, sm: 11 }, lineHeight: 1.1, wordBreak: 'break-all' }}>
          {cell.pallet.pallet_number}
        </Typography>
      )}
    </>
  )

  if (isTransfer) {
    return (
      <Box role="img" aria-label={`${cell.code}, transfer point`} sx={{ ...sx, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {content}
      </Box>
    )
  }
  return (
    <ButtonBase
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={cell.pallet ? `${cell.code}, occupied, pallet ${cell.pallet.pallet_number}` : `${cell.code}, free`}
      sx={sx}
    >
      {content}
    </ButtonBase>
  )
}

export function WarehouseGrid({ cells, selected, flashing, onSelect }: Props) {
  const byCode = new Map(cells.map((cell) => [cell.code, cell]))
  const axis = { fontWeight: 700, color: 'text.secondary', textAlign: 'center', alignSelf: 'center', fontSize: 14 } as const
  return (
    <Box
      aria-label="Warehouse floor"
      sx={{ display: 'grid', gridTemplateColumns: 'auto repeat(5, minmax(0, 1fr))', gap: { xs: 0.75, sm: 1.25 }, maxWidth: 560, width: '100%' }}
    >
      {ROWS_TOP_TO_BOTTOM.map((row) => [
        <Typography key={`label-${row}`} sx={{ ...axis, pr: 0.5 }}>
          {row}
        </Typography>,
        ...COLUMNS.map((column) => {
          const cell = byCode.get(`${column}${row}`)
          return cell ? (
            <CellView
              key={cell.code}
              cell={cell}
              selected={selected === cell.code}
              flashing={flashing.has(cell.code)}
              onSelect={() => onSelect(cell.code)}
            />
          ) : (
            <Box key={`${column}${row}`} />
          )
        }),
      ])}
      <Box />
      {COLUMNS.map((column) => (
        <Typography key={column} sx={axis}>
          {column}
        </Typography>
      ))}
    </Box>
  )
}

export function Legend() {
  const items = [
    { key: 'free', text: 'Free storage', style: STYLES.free, dashed: false },
    { key: 'occupied', text: 'Occupied storage', style: STYLES.occupied, dashed: false },
    { key: 'transfer', text: 'A1 transfer point', style: STYLES.transfer, dashed: true },
  ]
  return (
    <Box aria-label="Legend" sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
      {items.map((item) => (
        <Box key={item.key} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box
            sx={{
              width: 20,
              height: 20,
              borderRadius: 0.75,
              bgcolor: item.style.bg,
              border: `2px ${item.dashed ? 'dashed' : 'solid'} ${item.style.border}`,
            }}
          />
          <Typography variant="body2">{item.text}</Typography>
        </Box>
      ))}
    </Box>
  )
}
