import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import { toast } from '../../../lib/toast'

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function AuthHeading({ title, subtitle }) {
  return (
    <div className="mb-8">
      <h1 className="text-[28px] leading-tight font-bold tracking-[-0.02em]">{title}</h1>
      {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
    </div>
  )
}

// full-width primary button; shows a spinner and blocks clicks while the form is being sent
export function SubmitButton({ submitting, children }) {
  return (
    <Button
      type="submit"
      variant="contained"
      size="large"
      fullWidth
      disabled={submitting}
      aria-busy={submitting}
      startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : null}
    >
      {children}
    </Button>
  )
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-3 text-xs font-medium tracking-wide text-muted uppercase">
      <span className="h-px flex-1 bg-line" />
      hoặc
      <span className="h-px flex-1 bg-line" />
    </div>
  )
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.81Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.29 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.28a12 12 0 0 0 0 10.78l4.01-3.1Z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.28 6.61l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77Z" />
    </svg>
  )
}

// shortcut: Google sign-in is not built on the backend yet; wire it to an OAuth endpoint when it is
export function GoogleButton() {
  return (
    <Button variant="outlined" size="large" fullWidth startIcon={<GoogleLogo />} onClick={() => toast.info('Đăng nhập bằng Google sắp ra mắt.')}>
      Tiếp tục với Google
    </Button>
  )
}
