import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import { CircleAlert, Inbox, RotateCw } from 'lucide-react'

export function LoadingState({ label = 'Đang tải...' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-muted" role="status">
      <CircularProgress size={20} />
      <span className="text-sm">{label}</span>
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card my-4 flex flex-wrap items-center gap-3 p-4" role="alert">
      <span className="chip-red flex size-10 shrink-0 items-center justify-center rounded-control bg-[color-mix(in_srgb,currentColor_10%,transparent)]">
        <CircleAlert size={20} aria-hidden="true" />
      </span>
      <p className="min-w-0 flex-1 text-sm">{message}</p>
      {onRetry && (
        <Button variant="outlined" size="small" startIcon={<RotateCw size={16} />} onClick={onRetry}>
          Thử lại
        </Button>
      )}
    </div>
  )
}

// soft illustration + one optional call to action
// illustration: optional decorative element shown instead of the icon badge
export function EmptyState({ message, title, icon: Icon = Inbox, illustration, action }) {
  return (
    <div className="flex flex-col items-center px-4 py-16 text-center">
      {illustration ? (
        <div className="mb-6">{illustration}</div>
      ) : (
        <div className="relative mb-5">
          <div className="accent-gradient absolute inset-0 scale-150 rounded-full opacity-15 blur-2xl" aria-hidden="true" />
          <span className="relative flex size-16 items-center justify-center rounded-2xl border border-line bg-surface text-accent shadow-soft">
            <Icon size={28} strokeWidth={1.75} aria-hidden="true" />
          </span>
        </div>
      )}
      {title && <h2 className="text-lg font-semibold">{title}</h2>}
      <p className={`max-w-sm text-sm text-muted ${title ? 'mt-1.5' : ''}`}>{message}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
