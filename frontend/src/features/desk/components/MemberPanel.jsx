import Button from '@mui/material/Button'
import { CalendarClock, HandHelping, RefreshCw, Undo2 } from 'lucide-react'
import { useCallback } from 'react'
import { loanApi } from '../../../api/loanApi'
import { useApiData } from '../../../api/useApiData'
import Avatar from '../../../components/Avatar'
import { ErrorState } from '../../../components/StatusStates'
import StatusChip from '../../../components/StatusChip'
import LoanRow from '../../loans/components/LoanRow'
import { RESERVATION_STATUS, reservationHint } from '../../reservations/status'
import WalkInLoan from './WalkInLoan'

function SectionTitle({ children, count }) {
  return (
    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
      {children}
      <span className="tabular rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted">{count}</span>
    </h3>
  )
}

// run(action, successMessage) is supplied by the desk page: it shows the result and refreshes every panel
export default function MemberPanel({ userId, refreshKey, run }) {
  // refreshKey is a deliberate extra dependency: it changes after every desk action, so the summary is re-read
  // without remounting (a remount would blank the panel on every click)
  const load = useCallback(() => loanApi.member(userId), [userId, refreshKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const { data: member, error, loading, reload } = useApiData(load)

  if (loading && !member) {
    return (
      <div className="flex flex-col gap-4" aria-hidden="true">
        <div className="skeleton h-16" />
        <div className="skeleton h-20" />
        <div className="skeleton h-20" />
      </div>
    )
  }
  if (error) return <ErrorState message={error.message} onRetry={reload} />

  const { user, plan, activeLoans, openReservations } = member
  const atLimit = activeLoans.length >= plan.maxActiveLoans

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={user.fullName} size={52} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold tracking-tight">{user.fullName}</h2>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <StatusChip tone="sky">Gói {plan.name}</StatusChip>
          <span className="tabular text-xs text-muted">
            Đang mượn{' '}
            <strong className={atLimit ? 'chip-red' : 'text-fg'}>
              {activeLoans.length}/{plan.maxActiveLoans}
            </strong>
          </span>
        </div>
      </div>

      <section>
        <SectionTitle count={activeLoans.length}>Sách đang mượn</SectionTitle>
        {activeLoans.length === 0 && <p className="rounded-control bg-surface-2 p-3 text-sm text-muted">Không có sách nào.</p>}
        <div className="flex flex-col gap-2.5">
          {activeLoans.map((loan) => (
            <LoanRow
              key={loan.id}
              loan={loan}
              actions={
                <>
                  <Button size="small" startIcon={<RefreshCw size={15} />} onClick={() => run(() => loanApi.renewAtDesk(loan.id), 'Đã gia hạn.')}>
                    Gia hạn
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<Undo2 size={15} />}
                    onClick={() => run(() => loanApi.returnLoan(loan.id), `Đã nhận trả "${loan.bookTitle}".`)}
                  >
                    Nhận trả
                  </Button>
                </>
              }
            />
          ))}
        </div>
      </section>

      <section>
        <SectionTitle count={openReservations.length}>Phiếu đặt</SectionTitle>
        {openReservations.length === 0 && <p className="rounded-control bg-surface-2 p-3 text-sm text-muted">Không có phiếu đặt nào.</p>}
        <ul className="flex flex-col gap-2.5">
          {openReservations.map((reservation) => {
            const status = RESERVATION_STATUS[reservation.status]
            return (
              <li key={reservation.id} className="flex flex-wrap items-center gap-3 rounded-control border border-line p-3.5">
                <CalendarClock size={18} className="shrink-0 text-accent" aria-hidden="true" />
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate text-sm font-semibold">{reservation.bookTitle}</p>
                  <p className="text-xs text-muted">{reservationHint(reservation)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusChip tone={status.tone}>{status.label}</StatusChip>
                  {reservation.status === 'READY' && (
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<HandHelping size={15} />}
                      onClick={() => run(() => loanApi.checkout(user.id, reservation.bookId), `Đã giao "${reservation.bookTitle}".`)}
                    >
                      Giao sách
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="rounded-control border border-dashed border-line bg-surface-2/50 p-4">
        <h3 className="mb-3 text-sm font-semibold">Cho mượn sách trên kệ</h3>
        <WalkInLoan onLend={(bookId) => run(() => loanApi.checkout(user.id, bookId), 'Đã cho mượn.')} />
      </section>
    </div>
  )
}
