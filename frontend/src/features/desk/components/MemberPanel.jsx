import Button from '@mui/material/Button'
import { RefreshCw, Undo2 } from 'lucide-react'
import { useCallback, useState } from 'react'
import { toApiError } from '../../../api/errors'
import { loanApi } from '../../../api/loanApi'
import { useApiData } from '../../../api/useApiData'
import Avatar from '../../../components/Avatar'
import { ErrorState } from '../../../components/StatusStates'
import { toast } from '../../../lib/toast'
import LoanRow from '../../loans/components/LoanRow'
import { ReturnLoanDialog } from './LoanActionDialogs'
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
  // the loan being returned, as a DeskLoanRow: only the server's row carries the fine the dialog previews
  const [returnRow, setReturnRow] = useState(null)
  const [opening, setOpening] = useState(false)

  async function openReturn(loanId) {
    setOpening(true)
    try {
      const page = await loanApi.deskLoans({ tab: 'ACTIVE', userId, size: 50 })
      const row = page.content.find((item) => item.loan.id === loanId)
      if (row) {
        setReturnRow(row)
      } else {
        toast.error('Lượt mượn này không còn đang mở.')
        reload()
      }
    } catch (apiError) {
      toast.error(toApiError(apiError).message)
    }
    setOpening(false)
  }

  // the dialog has already returned the book; run() only shows the toast and refreshes the panels
  function returned(loan) {
    setReturnRow(null)
    run(
      async () => loan,
      loan.returnCondition === 'LOST' ? `Đã ghi nhận mất "${loan.bookTitle}" và trừ khỏi kho.` : `Đã nhận trả "${loan.bookTitle}".`,
    )
  }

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

  const { user, limits, activeLoans } = member
  const atLimit = activeLoans.length >= limits.maxActive

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={user.fullName} size={52} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold tracking-tight">{user.fullName}</h2>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className="tabular text-xs text-muted">
            Đang mượn{' '}
            <strong className={atLimit ? 'chip-red' : 'text-fg'}>
              {activeLoans.length}/{limits.maxActive}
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
                    onClick={() => openReturn(loan.id)}
                    disabled={opening}
                  >
                    Nhận trả
                  </Button>
                </>
              }
            />
          ))}
        </div>
      </section>

      <section className="rounded-control border border-dashed border-line bg-surface-2/50 p-4">
        <h3 className="mb-3 text-sm font-semibold">Cho mượn sách trên kệ</h3>
        <WalkInLoan onLend={(bookId) => run(() => loanApi.checkout(user.id, bookId), 'Đã cho mượn.')} />
      </section>

      {returnRow && <ReturnLoanDialog row={returnRow} onClose={() => setReturnRow(null)} onDone={returned} />}
    </div>
  )
}
