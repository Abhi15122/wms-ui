import { Alert, Box, Chip, LinearProgress, Paper, Stack, Typography } from '@mui/material'
import { useShuttle } from '../api/hooks'
import { formatTime } from '../format'

const STATUS_COLOR: Record<string, 'success' | 'info' | 'warning' | 'error' | 'default'> = {
  IDLE: 'success', MOVING: 'info', CHARGING: 'warning', FAULT: 'error', OFFLINE: 'default',
}

export function ShuttlePage() {
  const { data, isPending, isError } = useShuttle()
  if (isPending) return <Typography>Loading shuttle...</Typography>
  if (isError || !data) return <Alert severity="error">Could not load the shuttle status.</Alert>
  if (!data.identifier) return <Alert severity="info">No shuttle is registered.</Alert>

  const battery = data.battery_pct ?? 0
  return (
    <Stack spacing={2.5}>
      <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
        Shuttle status
      </Typography>
      <Paper variant="outlined" sx={{ p: 3, maxWidth: 480 }}>
        <Stack spacing={2.5}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography color="text.secondary">Identifier</Typography>
            <Typography sx={{ fontWeight: 700, fontSize: 20 }}>{data.identifier}</Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography color="text.secondary">Status</Typography>
            <Chip label={data.status} color={STATUS_COLOR[data.status ?? ''] ?? 'default'} />
          </Box>
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography color="text.secondary">Battery</Typography>
              <Typography sx={{ fontWeight: 700 }}>{battery}%</Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={battery}
              color={battery < 20 ? 'error' : battery < 50 ? 'warning' : 'success'}
              aria-label="Battery level"
              sx={{ height: 10, borderRadius: 5, mt: 1 }}
            />
          </Box>
          <Typography variant="caption" color="text.secondary">
            Last updated {formatTime(data.updated_at)}
          </Typography>
        </Stack>
      </Paper>
    </Stack>
  )
}
