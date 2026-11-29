import {
  Alert, Box, FormControlLabel, Paper, Stack, Switch, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, Typography,
} from '@mui/material'
import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useDashboard } from '../api/hooks'
import { formatDay, formatTime } from '../format'

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Paper variant="outlined" sx={{ p: 2, flex: '1 1 140px' }}>
      <Typography color="text.secondary" variant="body2">
        {label}
      </Typography>
      <Typography sx={{ fontSize: 30, fontWeight: 800 }}>{value}</Typography>
    </Paper>
  )
}

export function DashboardPage() {
  const { data, isPending, isError } = useDashboard()
  const [asTable, setAsTable] = useState(false)
  const [search, setSearch] = useState('')

  const pallets = useMemo(() => {
    const term = search.trim().toLowerCase()
    return (data?.active_pallets ?? []).filter(
      (p) => !term || [p.pallet_number, p.barcode, p.product_name, p.location].some((v) => v.toLowerCase().includes(term)),
    )
  }, [data, search])

  if (isPending) return <Typography>Loading dashboard...</Typography>
  if (isError || !data) return <Alert severity="error">Could not load the dashboard.</Alert>

  const chartData = data.history.map((point) => ({ ...point, day: formatDay(point.date) }))
  return (
    <Stack spacing={3}>
      <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
        Auditor dashboard
      </Typography>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
        <Stat label="Occupied" value={data.summary.occupied} />
        <Stat label="Free" value={data.summary.free} />
        <Stat label="Total storage" value={data.summary.storage_total} />
        <Stat label="Utilization" value={`${data.summary.utilization_pct}%`} />
      </Box>

      <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 3 } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
          <Typography variant="h6" component="h3">
            Last 7 days
          </Typography>
          <FormControlLabel control={<Switch checked={asTable} onChange={(e) => setAsTable(e.target.checked)} />} label="Show as table" />
        </Box>
        {asTable ? (
          <TableContainer>
            <Table size="small" aria-label="Occupancy by day">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell align="right">Occupied</TableCell>
                  <TableCell align="right">Free</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.history.map((point) => (
                  <TableRow key={point.date}>
                    <TableCell>{point.date}</TableCell>
                    <TableCell align="right">{point.occupied}</TableCell>
                    <TableCell align="right">{point.free}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <Box role="img" aria-label="Stacked bar chart of occupied and free storage locations for the last 7 days" sx={{ width: '100%', height: 280, mt: 2 }}>
            <ResponsiveContainer>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="occupied" name="Occupied" stackId="a" fill="#c62828" />
                <Bar dataKey="free" name="Free" stackId="a" fill="#2e7d32" />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        )}
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
          {data.history_definition}
        </Typography>
      </Paper>

      <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 3 } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 1 }}>
          <Typography variant="h6" component="h3">
            Pallets in the warehouse
          </Typography>
          <TextField size="small" label="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </Box>
        <TableContainer>
          <Table size="small" aria-label="Pallets in the warehouse">
            <TableHead>
              <TableRow>
                <TableCell>Location</TableCell>
                <TableCell>Pallet</TableCell>
                <TableCell>Barcode</TableCell>
                <TableCell>Product</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell>Loaded</TableCell>
                <TableCell>By</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pallets.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>{p.location}</TableCell>
                  <TableCell>{p.pallet_number}</TableCell>
                  <TableCell>{p.barcode}</TableCell>
                  <TableCell>{p.product_name}</TableCell>
                  <TableCell align="right">{p.quantity}</TableCell>
                  <TableCell>{formatTime(p.loaded_at)}</TableCell>
                  <TableCell>{p.loaded_by}</TableCell>
                </TableRow>
              ))}
              {pallets.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7}>No pallets match.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 3 } }}>
        <Typography variant="h6" component="h3" sx={{ mb: 1 }}>
          Recent activity
        </Typography>
        <TableContainer>
          <Table size="small" aria-label="Recent activity">
            <TableHead>
              <TableRow>
                <TableCell>When</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Pallet</TableCell>
                <TableCell>Location</TableCell>
                <TableCell>By</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.recent_activity.map((event, index) => (
                <TableRow key={`${event.at}-${index}`}>
                  <TableCell>{formatTime(event.at)}</TableCell>
                  <TableCell>{event.kind === 'LOAD' ? 'Loaded' : 'Unloaded'}</TableCell>
                  <TableCell>{event.pallet_number}</TableCell>
                  <TableCell>{event.location}</TableCell>
                  <TableCell>{event.user}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Stack>
  )
}
