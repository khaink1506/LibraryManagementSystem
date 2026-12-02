import { BookOpen } from 'lucide-react'
import { Link } from 'react-router'
import StatusChip from '../../../components/StatusChip'
import { daysUntil, formatDay } from '../format'

const DUE_SOON_DAYS = 3

function loanChip(loan) {
  if (loan.status === 'RETURNED') return <StatusChip tone="green">Đã trả</StatusChip>
  if (loan.overdue) return <StatusChip tone="red">Quá hạn</StatusChip>
  const days = daysUntil(loan.dueDate)
  if (days <= 0) return <StatusChip tone="amber">Hạn hôm nay</StatusChip>
  if (days <= DUE_SOON_DAYS) return <StatusChip tone="amber">Còn {days} ngày</StatusChip>
  return <StatusChip tone="sky">Còn {days} ngày</StatusChip>
}

// one loan with its due date and state; `actions` are buttons supplied by the page (renew, return...)
export default function LoanRow({ loan, actions }) {
  return (
    <div className="card flex flex-wrap items-center gap-4 p-4 sm:p-5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-accent/10 text-accent">
        <BookOpen size={20} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <Link to={`/books/${loan.bookId}`} className="font-semibold transition-colors hover:text-accent">
          {loan.bookTitle}
        </Link>
        <p className="mt-0.5 text-sm text-muted">
          {loan.status === 'RETURNED'
            ? `Đã trả ngày ${new Date(loan.returnedAt).toLocaleDateString('vi-VN')}`
            : `Hạn trả ${formatDay(loan.dueDate)} · đã gia hạn ${loan.renewCount} lần`}
        </p>
      </div>
      <div className="flex items-center gap-3">
        {loanChip(loan)}
        {actions}
      </div>
    </div>
  )
}
