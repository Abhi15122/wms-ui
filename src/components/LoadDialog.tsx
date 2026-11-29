import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField,
} from '@mui/material'
import { useState, type FormEvent } from 'react'
import { ApiError } from '../api/client'
import { useLoad } from '../api/hooks'
import type { LoadInput } from '../api/types'
import { useToast } from './Toast'

interface Props {
  open: boolean
  freeCodes: string[]
  initialLocation?: string
  onClose: () => void
}

type Form = { pallet_number: string; barcode: string; product_name: string; quantity: string; location: string }
type Errors = Partial<Record<keyof Form, string>>

// Mirrors the API rules so most mistakes are caught before a request. The API still re-checks everything.
function validate(form: Form): Errors {
  const errors: Errors = {}
  if (!/^[A-Za-z0-9-]{1,32}$/.test(form.pallet_number.trim())) errors.pallet_number = 'Letters, digits and hyphens only (max 32).'
  if (!/^[A-Za-z0-9-]{4,64}$/.test(form.barcode.trim())) errors.barcode = '4-64 letters, digits or hyphens.'
  if (!form.product_name.trim()) errors.product_name = 'Enter the product name.'
  else if (form.product_name.trim().length > 120) errors.product_name = 'Max 120 characters.'
  if (!/^\d+$/.test(form.quantity.trim()) || Number(form.quantity) < 1 || Number(form.quantity) > 1_000_000)
    errors.quantity = 'Whole number from 1 to 1,000,000.'
  if (!form.location) errors.location = 'Choose a free storage location.'
  return errors
}

export function LoadDialog({ open, freeCodes, initialLocation, onClose }: Props) {
  const load = useLoad()
  const notify = useToast()
  const empty: Form = { pallet_number: '', barcode: '', product_name: '', quantity: '', location: initialLocation ?? '' }
  const [form, setForm] = useState<Form>(empty)
  const [errors, setErrors] = useState<Errors>({})
  const [serverMessage, setServerMessage] = useState<string | null>(null)

  const set = (key: keyof Form) => (event: { target: { value: string } }) => {
    setForm((current) => ({ ...current, [key]: event.target.value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const found = validate(form)
    setErrors(found)
    setServerMessage(null)
    if (Object.keys(found).length > 0) return
    const input: LoadInput = {
      pallet_number: form.pallet_number.trim(),
      barcode: form.barcode.trim(),
      product_name: form.product_name.trim(),
      quantity: Number(form.quantity),
      location: form.location,
    }
    try {
      const result = await load.mutateAsync(input)
      notify(`Pallet ${result.pallet.pallet_number} stored at ${result.pallet.location}.`)
      onClose()
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      setServerMessage(error.message)
      setErrors(Object.fromEntries(Object.entries(error.fields).map(([key, value]) => [key, value.join(' ')])) as Errors)
      if (error.code === 'LOCATION_OCCUPIED') setForm((current) => ({ ...current, location: '' }))
    }
  }

  const field = (key: keyof Form, label: string, extra: object = {}) => ({
    label,
    value: form[key],
    onChange: set(key),
    error: Boolean(errors[key]),
    helperText: errors[key],
    required: true,
    fullWidth: true,
    ...extra,
  })

  return (
    <Dialog open={open} onClose={load.isPending ? undefined : onClose} fullWidth maxWidth="xs" aria-labelledby="load-title">
      <form onSubmit={submit} noValidate>
        <DialogTitle id="load-title">Load pallet</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {serverMessage && <Alert severity="error">{serverMessage}</Alert>}
            <TextField {...field('pallet_number', 'Pallet number')} autoFocus />
            <TextField {...field('barcode', 'Barcode')} />
            <TextField {...field('product_name', 'Item / product name')} />
            <TextField {...field('quantity', 'Quantity', { slotProps: { htmlInput: { inputMode: 'numeric' } } })} />
            <TextField {...field('location', 'Destination location', { select: true })}>
              {freeCodes.map((code) => (
                <MenuItem key={code} value={code}>
                  {code}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={load.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={load.isPending}>
            {load.isPending ? 'Loading...' : 'Load pallet'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
