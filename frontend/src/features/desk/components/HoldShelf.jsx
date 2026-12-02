import Button from '@mui/material/Button'
import { Archive, HandHelping } from 'lucide-react'
import { useCallback } from 'react'
import { loanApi } from '../../../api/loanApi'
import { useApiData } from '../../../api/useApiData'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { formatDateTime } from '../../reservations/status'

// copies set aside and waiting to be collected, soonest-expiring first
export default function HoldShelf({ refreshKey, run, onSelectMember }) {
  // refreshKey is a deliberate extra dependency: a new value after each desk action re-reads the shelf
  const load = useCallback(() => loanApi.holdShelf({ size: 20 }), [refreshKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const { data, error, loading, reload } = useApiData(load)

  if (loading && !data) {
    return (
      <div className="flex flex-col gap-2" aria-hidden="true">
        <div className="skeleton h-14" />
        <div className="skeleton h-14" />
      </div>
    )
  }
  if (error) return <ErrorState message={error.message} onRetry={reload} />
  if (data.content.length === 0) return <EmptyState icon={Archive} message="Không có sách nào đang chờ nhận." />

  return (
    <ul className="flex flex-col divide-y divide-line">
      {data.content.map((hold) => (
        <li key={hold.reservationId} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
          <div className="min-w-0 flex-1 basis-40">
            <p className="truncate text-sm font-semibold">{hold.bookTitle}</p>
            <p className="text-xs text-muted">
              <button type="button" className="font-medium text-accent hover:underline" onClick={() => onSelectMember(hold.userId)}>
                {hold.userFullName}
              </button>{' '}
              · giữ đến {formatDateTime(hold.holdExpiresAt)}
            </p>
          </div>
          <Button
            size="small"
            variant="contained"
            startIcon={<HandHelping size={15} />}
            onClick={() => run(() => loanApi.checkout(hold.userId, hold.bookId), `Đã giao "${hold.bookTitle}".`)}
          >
            Giao sách
          </Button>
        </li>
      ))}
    </ul>
  )
}
