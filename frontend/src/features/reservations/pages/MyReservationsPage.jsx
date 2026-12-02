import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Pagination from '@mui/material/Pagination'
import { CalendarClock, ConciergeBell, PackageCheck, Timer, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toApiError } from '../../../api/errors'
import { membershipApi } from '../../../api/membershipApi'
import { policyApi } from '../../../api/policyApi'
import { reservationApi } from '../../../api/reservationApi'
import { useApiData } from '../../../api/useApiData'
import PageHeader from '../../../components/PageHeader'
import StatusChip from '../../../components/StatusChip'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { itemVariants, listVariants } from '../../../lib/motion'
import { toast } from '../../../lib/toast'
import BookCover from '../../catalog/components/BookCover'
import ReservationIllustration from '../components/ReservationIllustration'
import { RESERVATION_STATUS, formatDateTime } from '../status'

const PAGE_SIZE = 20
const MAX_DOTS = 10
const isOpen = (reservation) => reservation.status === 'WAITING' || reservation.status === 'READY'
const formatDate = (instant) => new Date(instant).toLocaleDateString('vi-VN')
const shortDate = (instant) => new Date(instant).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })

// "now", refreshed every minute, so the pickup countdowns stay current
function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])
  return now
}

function countdown(until, now) {
  const minutes = Math.floor((new Date(until).getTime() - now) / 60_000)
  if (minutes <= 0) return 'đã hết thời gian giữ'
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  if (days > 0) return `còn ${days} ngày ${hours} giờ`
  if (hours > 0) return `còn ${hours} giờ ${minutes % 60} phút`
  return `còn ${minutes} phút`
}

// you among the people waiting: ahead = filled, you = accent, behind = outlined
function QueueStepper({ position, length }) {
  if (length > MAX_DOTS) {
    return (
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <div className="accent-gradient h-full rounded-full" style={{ width: `${((length - position + 1) / length) * 100}%` }} />
      </div>
    )
  }
  return (
    <div className="flex items-center gap-1.5" aria-hidden="true">
      {Array.from({ length }, (_, i) => {
        const place = i + 1
        if (place === position) return <span key={i} className="accent-gradient size-3.5 rounded-full ring-4 ring-accent/15" />
        return <span key={i} className={`size-2.5 rounded-full ${place < position ? 'bg-muted/50' : 'border-2 border-line'}`} />
      })}
    </div>
  )
}

function StatusPanel({ reservation, now }) {
  if (reservation.status === 'WAITING') {
    const ahead = reservation.queuePosition - 1
    return (
      <div className="flex flex-col gap-2.5">
        <p className="flex items-baseline gap-2">
          <span className="tabular text-gradient text-[34px] leading-none font-extrabold">#{reservation.queuePosition}</span>
          <span className="text-sm text-muted">trong hàng đợi</span>
        </p>
        <QueueStepper position={reservation.queuePosition} length={reservation.queueLength} />
        <p className="text-xs text-muted">
          {ahead === 0 ? 'Bạn đứng đầu, sẽ được giữ sách khi có bản trả về.' : `${ahead} người đứng trước bạn · ${reservation.queueLength} người đang chờ`}
        </p>
      </div>
    )
  }
  if (reservation.status === 'READY') {
    return (
      <div className="flex flex-col gap-1.5">
        <p className="text-[17px] font-bold text-[#079455] dark:text-[#47cd89]">Nhận trước {shortDate(reservation.holdExpiresAt)}</p>
        <p className="flex items-center gap-1.5 text-sm text-muted">
          <Timer size={15} aria-hidden="true" /> {countdown(reservation.holdExpiresAt, now)}
        </p>
      </div>
    )
  }
  if (reservation.status === 'EXPIRED') {
    return <p className="text-sm text-muted">Hết hạn giữ lúc {formatDateTime(reservation.holdExpiresAt ?? reservation.closedAt)}</p>
  }
  return <p className="text-sm text-muted">{reservation.closedAt ? `Đóng ngày ${formatDate(reservation.closedAt)}` : ''}</p>
}

function ReservationCard({ reservation, now, onCancel, onPickup }) {
  const status = RESERVATION_STATUS[reservation.status]
  const ready = reservation.status === 'READY'
  const open = isOpen(reservation)

  return (
    <motion.li
      variants={itemVariants}
      className={`card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5 ${ready ? 'ring-2 ring-[#12b76a]/40' : ''} ${open ? '' : 'opacity-75'}`}
    >
      <div className="flex min-w-0 flex-1 gap-4">
        <Link to={`/books/${reservation.bookId}`} tabIndex={-1} aria-hidden="true" className="shrink-0">
          <BookCover book={{ title: reservation.bookTitle, coverUrl: reservation.bookCoverUrl }} className="aspect-[2/3] w-16 sm:w-20" />
        </Link>
        <div className="min-w-0">
          <StatusChip tone={status.tone}>{status.label}</StatusChip>
          <Link to={`/books/${reservation.bookId}`} className="mt-2 line-clamp-2 block font-semibold transition-colors hover:text-accent">
            {reservation.bookTitle}
          </Link>
          {reservation.bookAuthor && <p className="truncate text-sm text-muted">{reservation.bookAuthor}</p>}
          <p className="mt-1 text-xs text-muted">Đặt ngày {formatDate(reservation.queuedAt)}</p>
        </div>
      </div>

      <div className="sm:w-60">
        <StatusPanel reservation={reservation} now={now} />
      </div>

      {open && (
        <div className="flex gap-2 sm:flex-col sm:items-stretch">
          {ready && (
            <Button variant="contained" size="small" startIcon={<PackageCheck size={16} />} onClick={() => onPickup(reservation)}>
              Nhận sách
            </Button>
          )}
          <Button size="small" color="error" startIcon={<X size={15} />} onClick={() => onCancel(reservation)}>
            Hủy đặt
          </Button>
        </div>
      )}
    </motion.li>
  )
}

function CancelDialog({ reservation, onClose, onCancelled }) {
  const [submitting, setSubmitting] = useState(false)

  async function cancel() {
    setSubmitting(true)
    try {
      await reservationApi.cancel(reservation.id)
      toast.success('Đã hủy phiếu đặt.')
      onCancelled()
    } catch (apiError) {
      toast.error(toApiError(apiError).message)
      setSubmitting(false)
    }
  }

  return (
    <Dialog open onClose={submitting ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Hủy đặt “{reservation.bookTitle}”?</DialogTitle>
      <DialogContent className="text-sm text-muted">
        {reservation.status === 'READY'
          ? 'Bản sách đang giữ cho bạn sẽ được chuyển cho người kế tiếp trong hàng đợi. Bạn không thể lấy lại chỗ này.'
          : 'Bạn sẽ rời hàng đợi và mất vị trí hiện tại. Muốn mượn lại, bạn phải đặt từ đầu.'}
      </DialogContent>
      <DialogActions className="!px-6 !pb-5">
        <Button onClick={onClose} disabled={submitting}>
          Giữ phiếu
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={cancel}
          disabled={submitting}
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : null}
        >
          Hủy đặt
        </Button>
      </DialogActions>
    </Dialog>
  )
}

// READY = the copy is already set aside; picking it up happens at the desk, so this only explains how
function PickupDialog({ reservation, plan, now, onClose }) {
  const due = new Date(now)
  if (plan) due.setDate(due.getDate() + plan.loanPeriodDays)
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Nhận “{reservation.bookTitle}”</DialogTitle>
      <DialogContent className="flex flex-col gap-3 text-sm">
        <div className="flex items-start gap-3 rounded-control bg-surface-2 p-3.5">
          <ConciergeBell size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
          <p>
            Đến <strong>quầy thủ thư</strong> trước <strong className="tabular">{formatDateTime(reservation.holdExpiresAt)}</strong> và báo tên tài khoản. Thủ
            thư sẽ giao sách đang giữ cho bạn.
          </p>
        </div>
        {plan && (
          <div className="flex items-start gap-3 rounded-control border border-line p-3.5">
            <CalendarClock size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
            <p>
              Nếu nhận hôm nay, hạn trả là <strong className="tabular">{due.toLocaleDateString('vi-VN')}</strong>
              <span className="text-muted">
                {' '}
                ({plan.loanPeriodDays} ngày theo gói {plan.name}).
              </span>
            </p>
          </div>
        )}
        <p className="text-muted">Quá thời gian giữ, phiếu sẽ hết hạn và sách được chuyển cho người kế tiếp.</p>
      </DialogContent>
      <DialogActions className="!px-6 !pb-5">
        <Button variant="contained" onClick={onClose}>
          Đã hiểu
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default function MyReservationsPage() {
  const [params, setParams] = useSearchParams()
  const page = params.get('page') ?? '0'
  const load = useCallback(() => reservationApi.mine({ page, size: PAGE_SIZE }), [page])
  const reservations = useApiData(load)
  const holdPeriod = useApiData(policyApi.holdPeriod)
  const subscription = useApiData(membershipApi.mySubscription)
  const now = useNow()
  const [cancelling, setCancelling] = useState(null)
  const [pickingUp, setPickingUp] = useState(null)

  const all = reservations.data?.content ?? []
  // open ones first (ready before waiting), closed ones below
  const openOnes = all.filter(isOpen).sort((a, b) => (a.status === b.status ? 0 : a.status === 'READY' ? -1 : 1))
  const closedOnes = all.filter((reservation) => !isOpen(reservation))
  const days = holdPeriod.data?.holdPeriodDays

  return (
    <div>
      <PageHeader title="Sách đã đặt" description="Phiếu đặt mượn và vị trí của bạn trong hàng đợi." />

      <Alert severity="info" className="mb-6">
        Khi có bản sách được trả, người đứng đầu hàng đợi được giữ sách
        {days ? ` trong ${days} ngày` : ''} để đến quầy nhận. Quá thời gian này, sách chuyển cho người kế tiếp.
      </Alert>

      {reservations.loading && (
        <div className="flex flex-col gap-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-32" />
          ))}
        </div>
      )}
      {reservations.error && <ErrorState message={reservations.error.message} onRetry={reservations.reload} />}
      {reservations.data &&
        !reservations.loading &&
        (all.length === 0 ? (
          <EmptyState
            illustration={<ReservationIllustration />}
            title="Bạn chưa đặt cuốn sách nào"
            message="Đặt trước sách đang hết để giữ chỗ trong hàng đợi, hoặc giữ ngay sách còn trên kệ."
            action={
              <Button component={Link} to="/books" variant="contained">
                Xem kho sách
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col gap-8">
            {openOnes.length > 0 && (
              <motion.ul key={`open-${page}`} variants={listVariants} initial="hidden" animate="show" className="flex flex-col gap-3">
                {openOnes.map((reservation) => (
                  <ReservationCard key={reservation.id} reservation={reservation} now={now} onCancel={setCancelling} onPickup={setPickingUp} />
                ))}
              </motion.ul>
            )}
            {closedOnes.length > 0 && (
              <section>
                <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">Đã đóng</h2>
                <motion.ul key={`closed-${page}`} variants={listVariants} initial="hidden" animate="show" className="flex flex-col gap-3">
                  {closedOnes.map((reservation) => (
                    <ReservationCard key={reservation.id} reservation={reservation} now={now} />
                  ))}
                </motion.ul>
              </section>
            )}
          </div>
        ))}
      {reservations.data?.totalPages > 1 && (
        <div className="mt-8 flex justify-center">
          <Pagination
            shape="rounded"
            count={reservations.data.totalPages}
            page={reservations.data.page + 1}
            onChange={(_, next) => setParams({ page: String(next - 1) })}
          />
        </div>
      )}

      {cancelling && (
        <CancelDialog
          reservation={cancelling}
          onClose={() => setCancelling(null)}
          onCancelled={() => {
            setCancelling(null)
            reservations.reload()
          }}
        />
      )}
      {pickingUp && <PickupDialog reservation={pickingUp} plan={subscription.data?.plan} now={now} onClose={() => setPickingUp(null)} />}
    </div>
  )
}
