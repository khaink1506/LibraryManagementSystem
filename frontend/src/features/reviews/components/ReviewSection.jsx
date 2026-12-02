import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import Pagination from '@mui/material/Pagination'
import Rating from '@mui/material/Rating'
import TextField from '@mui/material/TextField'
import { BadgeCheck, Flag, Lock, MessageSquareText, Pencil, Star, ThumbsUp, Trash2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useCallback, useState } from 'react'
import { useSelector } from 'react-redux'
import { toApiError } from '../../../api/errors'
import { reviewApi } from '../../../api/reviewApi'
import { useApiData } from '../../../api/useApiData'
import Avatar from '../../../components/Avatar'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { itemVariants, listVariants } from '../../../lib/motion'
import { toast } from '../../../lib/toast'
import { formatDate } from '../../membership/format'

const SORTS = [
  { value: 'createdAt,desc', label: 'Mới nhất' },
  { value: 'helpfulCount,desc', label: 'Hữu ích nhất' },
  { value: 'rating,desc', label: 'Điểm cao nhất' },
  { value: 'rating,asc', label: 'Điểm thấp nhất' },
]
const PAGE_SIZE = 5

function RatingSummary({ book, counts }) {
  const total = counts.reduce((sum, n) => sum + n, 0)
  return (
    <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr] sm:gap-10">
      <div className="text-center sm:text-left">
        <p className="tabular text-[56px] leading-none font-extrabold tracking-tight">
          {book.reviewCount > 0 ? Number(book.avgRating).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '–'}
        </p>
        <Rating value={Number(book.avgRating ?? 0)} precision={0.1} readOnly className="mt-2" aria-label="Điểm trung bình" />
        <p className="text-sm text-muted">{book.reviewCount > 0 ? `${book.reviewCount} đánh giá` : 'Chưa có đánh giá'}</p>
      </div>
      <ul className="flex flex-col gap-2" aria-label="Phân bố số sao">
        {[5, 4, 3, 2, 1].map((stars) => {
          const count = counts[stars - 1]
          const percent = total > 0 ? Math.round((count / total) * 100) : 0
          return (
            <li key={stars} className="flex items-center gap-3 text-sm">
              <span className="flex w-8 shrink-0 items-center gap-1 text-muted">
                {stars} <Star size={13} className="fill-[#fdb022] text-[#fdb022]" aria-hidden="true" />
              </span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
                <motion.span
                  className="block h-full rounded-full bg-[#fdb022]"
                  initial={{ width: 0 }}
                  animate={{ width: `${percent}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                />
              </span>
              <span className="tabular w-10 shrink-0 text-right text-muted" aria-label={`${count} đánh giá ${stars} sao`}>
                {count}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function ReviewForm({ bookId, existing, onSaved }) {
  const [rating, setRating] = useState(existing?.rating ?? 0)
  const [comment, setComment] = useState(existing?.comment ?? '')
  const [editing, setEditing] = useState(!existing)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function save(event) {
    event.preventDefault()
    if (!rating) return setError('Hãy chọn số sao')
    setError(null)
    setSubmitting(true)
    try {
      const body = { rating, comment }
      await (existing ? reviewApi.update(existing.id, body) : reviewApi.create(bookId, body))
      setEditing(false)
      toast.success(existing ? 'Đã cập nhật đánh giá.' : 'Cảm ơn bạn đã đánh giá!')
      onSaved()
    } catch (apiError) {
      const problem = toApiError(apiError)
      setError(problem.fieldErrors.rating ?? problem.fieldErrors.comment ?? problem.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function remove() {
    if (!window.confirm('Xóa đánh giá của bạn?')) return
    try {
      await reviewApi.remove(existing.id)
      toast.success('Đã xóa đánh giá.')
      onSaved()
    } catch (apiError) {
      toast.error(toApiError(apiError).message)
    }
  }

  if (!editing) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-control border border-line bg-surface-2 p-4">
        {existing.hidden && (
          <Alert severity="warning" className="w-full">
            Đánh giá của bạn đã bị quản trị viên ẩn nên không hiển thị với người khác và không tính vào điểm của sách.
          </Alert>
        )}
        <p className="flex-1 text-sm">
          Bạn đã đánh giá <strong>{existing.rating}★</strong> cho cuốn sách này.
        </p>
        <Button size="small" variant="outlined" startIcon={<Pencil size={15} />} onClick={() => setEditing(true)}>
          Sửa
        </Button>
        <Button size="small" color="error" startIcon={<Trash2 size={15} />} onClick={remove}>
          Xóa
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-4 rounded-control border border-line bg-surface-2 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{existing ? 'Sửa đánh giá' : 'Viết đánh giá'}</h3>
        <Rating
          value={rating}
          onChange={(_, value) => {
            setRating(value ?? 0)
            setError(null)
          }}
          size="large"
          aria-label="Chọn số sao"
        />
      </div>
      {error && <Alert severity="error">{error}</Alert>}
      <TextField
        label="Cảm nhận của bạn (không bắt buộc)"
        multiline
        minRows={3}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        helperText={`${comment.length}/2000`}
        slotProps={{ htmlInput: { maxLength: 2000 } }}
      />
      <div className="flex gap-2">
        <Button type="submit" variant="contained" disabled={submitting}>
          {existing ? 'Lưu thay đổi' : 'Gửi đánh giá'}
        </Button>
        {existing && <Button onClick={() => setEditing(false)}>Hủy</Button>}
      </div>
    </form>
  )
}

function MyReview({ bookId, onChanged }) {
  const load = useCallback(() => reviewApi.myStatus(bookId), [bookId])
  const status = useApiData(load)

  if (!status.data) return null
  if (!status.data.canReview) return <ReviewLockedNote />
  return (
    <ReviewForm
      key={status.data.review?.updatedAt ?? 'new'}
      bookId={bookId}
      existing={status.data.review}
      onSaved={() => {
        status.reload()
        onChanged()
      }}
    />
  )
}

function ReviewLockedNote() {
  return (
    <p className="flex items-center gap-2.5 rounded-control bg-surface-2 p-4 text-sm text-muted">
      <Lock size={16} className="shrink-0" aria-hidden="true" />
      Chỉ bạn đọc đã mượn và trả cuốn sách này mới có thể đánh giá.
    </p>
  )
}

function HelpfulButton({ review, user }) {
  // local copy: a vote updates this button without reloading the whole list
  const [state, setState] = useState({ count: review.helpfulCount, voted: review.votedByMe })
  const [busy, setBusy] = useState(false)
  const own = user && user.id === review.userId

  async function toggle() {
    if (!user) return toast.info('Đăng nhập để bình chọn đánh giá hữu ích.')
    setBusy(true)
    try {
      const result = await (state.voted ? reviewApi.unmarkHelpful(review.id) : reviewApi.markHelpful(review.id))
      setState({ count: result.helpfulCount, voted: result.votedByMe })
    } catch (apiError) {
      toast.error(toApiError(apiError).message)
    } finally {
      setBusy(false)
    }
  }

  if (own) {
    return state.count > 0 ? <span className="text-xs text-muted">{state.count} người thấy hữu ích</span> : null
  }
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={state.voted}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
        state.voted ? 'border-accent/40 bg-accent/10 text-accent' : 'border-line text-muted hover:bg-surface-2 hover:text-fg'
      }`}
    >
      <ThumbsUp size={14} className={state.voted ? 'fill-current' : ''} aria-hidden="true" />
      Hữu ích{state.count > 0 && <span className="tabular">({state.count})</span>}
    </button>
  )
}

const REPORT_REASONS = ['Spam hoặc quảng cáo', 'Ngôn từ không phù hợp', 'Không liên quan đến cuốn sách', 'Tiết lộ nội dung (spoiler)']

// flag someone else's review; one report per reader, so the button turns into "Đã báo cáo" afterwards
function ReportButton({ review, user }) {
  const [reported, setReported] = useState(review.reportedByMe)
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  if (user && user.id === review.userId) return null
  if (reported) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted">
        <Flag size={13} aria-hidden="true" /> Đã báo cáo
      </span>
    )
  }

  async function submit() {
    setBusy(true)
    try {
      await reviewApi.report(review.id, reason.trim())
      setReported(true)
      setOpen(false)
      toast.success('Cảm ơn bạn, quản trị viên sẽ xem xét đánh giá này.')
    } catch (apiError) {
      toast.error(toApiError(apiError).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => (user ? setOpen(true) : toast.info('Đăng nhập để báo cáo đánh giá.'))}
        className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-muted transition-colors hover:bg-surface-2 hover:text-fg"
      >
        <Flag size={13} aria-hidden="true" /> Báo cáo
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Báo cáo đánh giá</DialogTitle>
        <DialogContent className="flex flex-col gap-3">
          <p className="text-sm text-muted">Đánh giá của {review.userName} vi phạm điều gì?</p>
          <div className="flex flex-wrap gap-1.5">
            {REPORT_REASONS.map((preset) => (
              <button
                key={preset}
                type="button"
                aria-pressed={reason === preset}
                onClick={() => setReason(preset)}
                className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                  reason === preset ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted hover:bg-surface-2'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          <TextField
            label="Lý do"
            multiline
            minRows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            helperText={`${reason.length}/300`}
            slotProps={{ htmlInput: { maxLength: 300 } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Hủy</Button>
          <Button variant="contained" onClick={submit} disabled={!reason.trim() || busy}>
            Gửi báo cáo
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

// onChanged: the book's average must be reloaded after the reader's own review changes
export default function ReviewSection({ book, onChanged }) {
  const user = useSelector((state) => state.auth.user)
  const [page, setPage] = useState(0)
  const [sort, setSort] = useState(SORTS[0].value)
  const loadReviews = useCallback(() => reviewApi.forBook(book.id, { page, size: PAGE_SIZE, sort }), [book.id, page, sort])
  const loadSummary = useCallback(() => reviewApi.summary(book.id), [book.id])
  const reviews = useApiData(loadReviews)
  const summary = useApiData(loadSummary)

  function changed() {
    reviews.reload()
    summary.reload()
    onChanged()
  }

  return (
    <div className="flex flex-col gap-8">
      {summary.data ? <RatingSummary book={book} counts={summary.data.counts} /> : <div className="skeleton h-36" aria-hidden="true" />}

      {user ? <MyReview bookId={book.id} onChanged={changed} /> : <ReviewLockedNote />}

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-[17px] font-semibold">
            {book.reviewCount > 0 ? `${book.reviewCount} đánh giá` : 'Đánh giá'}
          </h3>
          {book.reviewCount > 1 && (
            <TextField
              select
              size="small"
              label="Sắp xếp"
              className="min-w-44"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value)
                setPage(0)
              }}
            >
              {SORTS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          )}
        </div>

        {reviews.loading && (
          <div className="mt-4 space-y-4" aria-hidden="true">
            <div className="skeleton h-20" />
            <div className="skeleton h-20" />
          </div>
        )}
        {reviews.error && <ErrorState message={reviews.error.message} onRetry={reviews.reload} />}
        {reviews.data &&
          !reviews.loading &&
          (reviews.data.content.length === 0 ? (
            <EmptyState icon={MessageSquareText} message="Chưa có ai đánh giá cuốn sách này." />
          ) : (
            <motion.ul key={`${sort}-${page}`} variants={listVariants} initial="hidden" animate="show" className="divide-y divide-line">
              {reviews.data.content.map((review) => (
                <motion.li key={review.id} variants={itemVariants} className="flex gap-3.5 py-5">
                  <Avatar name={review.userName} size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-semibold">{review.userName}</span>
                      {/* every reviewer has borrowed and returned the book: the backend refuses anyone else */}
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#079455]/10 px-2 py-0.5 text-[11px] font-semibold text-[#079455] dark:text-[#47cd89]">
                        <BadgeCheck size={13} aria-hidden="true" /> Đã mượn sách
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <Rating value={review.rating} size="small" readOnly aria-label={`${review.rating} sao`} />
                      <span className="text-xs text-muted">{formatDate(review.createdAt)}</span>
                    </div>
                    {review.comment && <p className="mt-2 leading-7 whitespace-pre-line text-fg/85">{review.comment}</p>}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <HelpfulButton key={`${review.id}-${review.helpfulCount}-${review.votedByMe}`} review={review} user={user} />
                      <ReportButton key={`report-${review.id}-${review.reportedByMe}`} review={review} user={user} />
                    </div>
                  </div>
                </motion.li>
              ))}
            </motion.ul>
          ))}
        {reviews.data?.totalPages > 1 && (
          <div className="mt-4 flex justify-center">
            <Pagination shape="rounded" count={reviews.data.totalPages} page={page + 1} onChange={(_, next) => setPage(next - 1)} />
          </div>
        )}
      </div>
    </div>
  )
}
