import { Alert, Snackbar, type AlertColor } from '@mui/material'
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

type Notify = (message: string, severity?: AlertColor) => void
const ToastContext = createContext<Notify>(() => {})

export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; severity: AlertColor } | null>(null)
  const notify = useCallback<Notify>((message, severity = 'success') => setToast({ message, severity }), [])
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <Snackbar
        open={toast !== null}
        autoHideDuration={5000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {toast ? (
          <Alert severity={toast.severity} variant="filled" onClose={() => setToast(null)} role="status">
            {toast.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </ToastContext.Provider>
  )
}
