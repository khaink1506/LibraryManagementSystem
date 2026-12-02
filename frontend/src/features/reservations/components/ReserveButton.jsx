import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import { BookCheck, BookmarkPlus, CalendarClock, CircleCheck, LogIn } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { reserveWithToast } from '../readerStatus'
import { reservationHint } from '../status'

// calendar day `days` from today, as dd/mm/yyyy
function dayFromToday(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toLocaleDateString('vi-VN')
}

function StatusBox({ title, message, to, linkLabel }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex w-full max-w-md items-start gap-3 rounded-control border border-line bg-surface p-3.5 shadow-soft"
      role="status"
    >
      <CircleCheck size={20} className="chip-green mt-px shrink-0" aria-hidden="true" />
      <div className="text-sm">
        <p className="font-semibold">{title}</p>
        {message && <p className="mt-0.5 text-muted">{message}</p>}
        <Link to={to} className="mt-1.5 inline-block font-semibold text-accent hover:underline">
          {linkLabel} →
        </Link>
      </div>
    </motion.div>
  )
}

// "Mượn ngay" confirmation: the copy is held at the desk; shows the due date if picked up today
export function ConfirmBorrowDialog({ open, book, plan, submitting, onClose, onConfirm }) {
  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Mượn “{book.title}”?</DialogTitle>
      <DialogContent className="flex flex-col gap-3 text-sm">
        <p className="text-muted">Thư viện sẽ giữ một bản cho bạn tại quầy. Hãy đến quầy thủ thư để nhận sách trong thời gian giữ.</p>
        <div className="flex items-start gap-3 rounded-control bg-surface-2 p-3.5">
          <CalendarClock size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
          <p>
            Nếu nhận sách hôm nay, hạn trả là <strong className="tabular">{dayFromToday(plan.loanPeriodDays)}</strong>
            <span className="text-muted">
              {' '}
              ({plan.loanPeriodDays} ngày theo gói {plan.name}).
            </span>
          </p>
        </div>
      </DialogContent>
      <DialogActions className="!px-6 !pb-5">
        <Button onClick={onClose} disabled={submitting}>
          Hủy
        </Button>
        <Button
          variant="contained"
          onClick={onConfirm}
          disabled={submitting}
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <BookCheck size={18} />}
        >
          Giữ sách cho tôi
        </Button>
      </DialogActions>
    </Dialog>
  )
}

// alerts on top, then one row: the main action followed by `children` (wishlist, share)
function Layout({ notice, children }) {
  return (
    <div className="flex flex-col gap-3">
      {notice}
      <div className="flex flex-wrap items-center gap-2.5">{children}</div>
    </div>
  )
}

// reader: { plan, activeLoans, openReservations } of the signed-in reader, undefined for visitors, null while loading.
// onReserved: reload the book and the reader's counts after a successful reservation.
// children: secondary buttons shown next to the main one.
export default function ReserveButton({ book, reader, onReserved, children }) {
  const location = useLocation()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  if (reader === undefined) {
    return (
      <Layout>
        <Button component={Link} to="/login" state={{ from: location.pathname }} variant="contained" size="large" startIcon={<LogIn size={18} />}>
          Đăng nhập để mượn
        </Button>
        {children}
      </Layout>
    )
  }
  if (reader === null) {
    return (
      <Layout>
        <div className="skeleton h-[42px] w-40" aria-hidden="true" />
        {children}
      </Layout>
    )
  }

  const borrowing = reader.activeLoans.find((loan) => loan.bookId === book.id)
  if (borrowing) {
    return <Layout notice={<StatusBox title="Bạn đang mượn cuốn này" to="/me/loans" linkLabel="Xem sách đang mượn" />}>{children}</Layout>
  }
  const existing = reader.openReservations.find((r) => r.bookId === book.id)
  if (existing) {
    const title = existing.status === 'READY' ? 'Sách đang được giữ cho bạn' : `Bạn đang ở vị trí #${existing.queuePosition} trong hàng đợi`
    return (
      <Layout notice={<StatusBox title={title} message={reservationHint(existing)} to="/me/reservations" linkLabel="Xem phiếu đặt của tôi" />}>
        {children}
      </Layout>
    )
  }

  const { plan } = reader
  const reservationLimitReached = reader.openReservations.length >= plan.maxActiveReservations
  const loanLimitReached = reader.activeLoans.length >= plan.maxActiveLoans
  const available = book.availableCopies > 0

  async function reserve() {
    setSubmitting(true)
    const ok = await reserveWithToast(book.id)
    setSubmitting(false)
    if (ok) {
      setConfirmOpen(false)
      onReserved()
    }
  }

  const upgrade = (
    <Button component={Link} to="/plans" color="inherit" size="small" className="!whitespace-nowrap">
      Nâng cấp gói
    </Button>
  )
  let notice = null
  if (reservationLimitReached) {
    notice = (
      <Alert severity="error" action={upgrade}>
        Bạn đã đạt giới hạn đặt trước của gói {plan.name} ({plan.maxActiveReservations} cuốn).
      </Alert>
    )
  } else if (loanLimitReached) {
    notice = (
      <Alert severity="warning" action={upgrade}>
        Bạn đang mượn {reader.activeLoans.length}/{plan.maxActiveLoans} cuốn, mức tối đa của gói {plan.name}. Bạn vẫn đặt được, nhưng phải trả bớt sách
        mới nhận thêm tại quầy.
      </Alert>
    )
  }

  return (
    <Layout notice={notice}>
      {available ? (
          <Button
            variant="contained"
            size="large"
            onClick={() => setConfirmOpen(true)}
            disabled={reservationLimitReached}
            startIcon={<BookCheck size={18} />}
          >
            Mượn ngay
          </Button>
        ) : (
          <Button
            variant="contained"
            size="large"
            onClick={reserve}
            disabled={reservationLimitReached || submitting}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <BookmarkPlus size={18} />}
          >
            Đặt trước
          </Button>
        )}
      {children}

      <ConfirmBorrowDialog
        open={confirmOpen}
        book={book}
        plan={plan}
        submitting={submitting}
        onClose={() => setConfirmOpen(false)}
        onConfirm={reserve}
      />
    </Layout>
  )
}
