import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Tooltip from '@mui/material/Tooltip'
import { BookCheck, BookmarkPlus, LogIn } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import StatusChip from '../../../components/StatusChip'
import { borrowState, reserveWithToast } from '../readerStatus'
import { ConfirmBorrowDialog } from './ReserveButton'

// compact borrow action for one row of a book list.
// reader: as for ReserveButton (undefined = visitor, null = loading); onDone: reload counts after a reservation
export default function QuickBorrowButton({ book, reader, onDone }) {
  const location = useLocation()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  if (reader === undefined) {
    return (
      <Button component={Link} to="/login" state={{ from: location.pathname + location.search }} variant="outlined" size="small" startIcon={<LogIn size={15} />}>
        Đăng nhập để mượn
      </Button>
    )
  }
  if (reader === null) return <div className="skeleton h-8 w-28" aria-hidden="true" />

  const state = borrowState(reader, book)
  if (state.kind === 'borrowing') return <StatusChip tone="sky">Bạn đang mượn</StatusChip>
  if (state.kind === 'reserved') {
    const { reservation } = state
    return (
      <StatusChip tone="green">{reservation.status === 'READY' ? 'Đang giữ cho bạn' : `Đã đặt · vị trí #${reservation.queuePosition}`}</StatusChip>
    )
  }

  async function reserve() {
    setSubmitting(true)
    const ok = await reserveWithToast(book.id)
    setSubmitting(false)
    if (ok) {
      setConfirmOpen(false)
      onDone()
    }
  }

  const limit = state.kind === 'limit'
  const button =
    book.availableCopies > 0 ? (
      <Button variant="contained" size="small" disabled={limit} onClick={() => setConfirmOpen(true)} startIcon={<BookCheck size={15} />}>
        Mượn ngay
      </Button>
    ) : (
      <Button
        variant="outlined"
        size="small"
        disabled={limit || submitting}
        onClick={reserve}
        startIcon={submitting ? <CircularProgress size={14} color="inherit" /> : <BookmarkPlus size={15} />}
      >
        Đặt trước
      </Button>
    )

  return (
    <>
      {limit ? (
        // a disabled button gets no hover events, so the tooltip sits on a wrapper
        <Tooltip title={`Bạn đã đạt giới hạn đặt trước của gói ${reader.plan.name} (${reader.plan.maxActiveReservations} cuốn)`}>
          <span>{button}</span>
        </Tooltip>
      ) : (
        button
      )}
      <ConfirmBorrowDialog
        open={confirmOpen}
        book={book}
        plan={reader.plan}
        submitting={submitting}
        onClose={() => setConfirmOpen(false)}
        onConfirm={reserve}
      />
    </>
  )
}
