import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'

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
