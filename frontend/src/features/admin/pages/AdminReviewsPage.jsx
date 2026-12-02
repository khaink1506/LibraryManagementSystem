import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Pagination from '@mui/material/Pagination'
import Rating from '@mui/material/Rating'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import { BadgeCheck, Eye, EyeOff, Flag, MessageSquareText, Trash2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toApiError } from '../../../api/errors'
import { reviewApi } from '../../../api/reviewApi'
import { useApiData } from '../../../api/useApiData'
import Avatar from '../../../components/Avatar'
import PageHeader from '../../../components/PageHeader'
import SearchField from '../../../components/SearchField'
import Segmented from '../../../components/Segmented'
import StatusChip from '../../../components/StatusChip'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { itemVariants, listVariants } from '../../../lib/motion'
import { toast } from '../../../lib/toast'
import BookCover from '../../catalog/components/BookCover'
import { formatDate } from '../../membership/format'
import { DeleteReviewDialog, HideReviewDialog, ReviewDetailDialog } from '../components/ReviewModerationDialogs'

const STATUS_TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'REPORTED', label: 'Bị báo cáo' },
  { value: 'PUBLISHED', label: 'Đang hiển thị' },
  { value: 'HIDDEN', label: 'Đã ẩn' },
]
const PAGE_SIZE = 12
const LONG_TEXT = 220

// the review text, cut to 3 lines with a "Xem thêm" toggle when it is long
function ReviewText({ text }) {
  const [open, setOpen] = useState(false)
  if (!text) return <p className="mt-2 text-sm text-muted italic">(Chỉ chấm sao, không có nội dung)</p>
  const long = text.length > LONG_TEXT
  return (
    <div className="mt-2">
      <p className={`text-sm leading-6 whitespace-pre-line ${long && !open ? 'line-clamp-3' : ''}`}>{text}</p>
      {long && (
        <button type="button" onClick={() => setOpen(!open)} className="mt-0.5 text-xs font-semibold text-accent hover:underline" aria-expanded={open}>
          {open ? 'Thu gọn' : 'Xem thêm'}
        </button>
      )}
    </div>
  )
}

function StatusBadge({ review }) {
  if (review.hidden) return <StatusChip tone="neutral">Đã ẩn</StatusChip>
  if (review.reportCount > 0) return <StatusChip tone="red">Bị báo cáo · {review.reportCount}</StatusChip>
  return <StatusChip tone="green">Đang hiển thị</StatusChip>
}

export default function AdminReviewsPage() {
  const [params, setParams] = useSearchParams()
  const query = params.toString()
  const [searchText, setSearchText] = useState(params.get('q') ?? '')
  const load = useCallback(() => {
    const p = new URLSearchParams(query)
    return reviewApi.adminList({
      status: p.get('status') || undefined,
      rating: p.get('rating') || undefined,
      q: p.get('q') || undefined,
      page: p.get('page') ?? 0,
      size: PAGE_SIZE,
    })
  }, [query])
  const reviews = useApiData(load)
  // { kind: 'view' | 'hide' | 'delete', review }
  const [dialog, setDialog] = useState(null)
  const [busyId, setBusyId] = useState(null)

  function updateFilters(changes) {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  function done(message) {
    setDialog(null)
    toast.success(message)
    reviews.reload()
  }

  async function unhide(review) {
    setBusyId(review.id)
    try {
      await reviewApi.unhide(review.id)
      toast.success('Đã hiện lại đánh giá.')
      await reviews.reload()
    } catch (apiError) {
      toast.error(toApiError(apiError).message)
    } finally {
      setBusyId(null)
    }
  }

  const rows = reviews.data?.content ?? []
  const filtered = ['status', 'rating', 'q'].some((key) => params.get(key))

  return (
    <div>
      <PageHeader title="Đánh giá" description="Kiểm duyệt đánh giá của bạn đọc: xem báo cáo, ẩn nội dung vi phạm hoặc xóa hẳn." />

      <div className="mb-4 overflow-x-auto">
        <Segmented id="review-status" label="Trạng thái" value={params.get('status') ?? ''} onChange={(status) => updateFilters({ status })} options={STATUS_TABS} />
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-80">
          <SearchField value={searchText} onChange={setSearchText} onSubmit={() => updateFilters({ q: searchText.trim() })} placeholder="Tên sách, tên hoặc email bạn đọc" />
        </div>
        <TextField select size="small" label="Số sao" className="min-w-36" value={params.get('rating') ?? ''} onChange={(e) => updateFilters({ rating: e.target.value })}>
          <MenuItem value="">Tất cả</MenuItem>
          {[5, 4, 3, 2, 1].map((stars) => (
            <MenuItem key={stars} value={String(stars)}>
              {stars} sao
            </MenuItem>
          ))}
        </TextField>
      </div>

      {reviews.loading && !reviews.data && (
        <div className="flex flex-col gap-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-36" />
          ))}
        </div>
      )}
      {reviews.error && <ErrorState message={reviews.error.message} onRetry={reviews.reload} />}
      {reviews.data &&
        (rows.length === 0 ? (
          <EmptyState icon={MessageSquareText} title="Không có đánh giá nào" message={filtered ? 'Thử bỏ bớt bộ lọc.' : 'Bạn đọc chưa viết đánh giá nào.'} />
        ) : (
          <motion.ul variants={listVariants} initial="hidden" animate="show" className="flex flex-col gap-3">
            {rows.map((review) => (
              <motion.li key={review.id} variants={itemVariants} className={`card p-4 sm:p-5 ${review.hidden ? 'opacity-75' : ''}`}>
                <div className="flex gap-4">
                  <Link to={`/books/${review.bookId}`} className="shrink-0" aria-label={`Mở sách ${review.bookTitle}`}>
                    <BookCover book={{ title: review.bookTitle, coverUrl: review.bookCoverUrl }} small className="aspect-[2/3] w-12" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link to={`/books/${review.bookId}`} className="block truncate font-semibold hover:text-accent">
                          {review.bookTitle}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                          <Avatar name={review.memberName} src={review.memberAvatarUrl} size={20} />
                          <span className="font-medium">{review.memberName}</span>
                          {review.verifiedReader && (
                            <Tooltip title="Đã mượn và trả cuốn sách này">
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#079455]/10 px-2 py-0.5 text-[11px] font-semibold text-[#079455] dark:text-[#47cd89]">
                                <BadgeCheck size={12} aria-hidden="true" /> Đã mượn sách
                              </span>
                            </Tooltip>
                          )}
                          <span className="text-xs text-muted">{formatDate(review.createdAt)}</span>
                        </div>
                      </div>
                      <StatusBadge review={review} />
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Rating value={review.rating} size="small" readOnly aria-label={`${review.rating} sao`} />
                      {review.helpfulCount > 0 && <span className="text-xs text-muted">{review.helpfulCount} người thấy hữu ích</span>}
                    </div>
                    <ReviewText key={review.id} text={review.comment} />
                    {review.hidden && (
                      <p className="mt-2 text-xs text-muted">
                        Ẩn bởi {review.hiddenBy ?? '—'}
                        {review.hideReason && ` · ${review.hideReason}`}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center justify-end gap-1 border-t border-line pt-3">
                      {review.reportCount > 0 && !review.hidden && (
                        <Button size="small" color="error" startIcon={<Flag size={14} />} onClick={() => setDialog({ kind: 'view', review })}>
                          Xem {review.reportCount} báo cáo
                        </Button>
                      )}
                      <span className="flex-1" />
                      <Tooltip title="Xem chi tiết">
                        <IconButton size="small" onClick={() => setDialog({ kind: 'view', review })} aria-label={`Xem đánh giá của ${review.memberName}`}>
                          <Eye size={17} />
                        </IconButton>
                      </Tooltip>
                      {review.hidden ? (
                        <Button size="small" startIcon={<Eye size={15} />} disabled={busyId === review.id} onClick={() => unhide(review)}>
                          Hiện lại
                        </Button>
                      ) : (
                        <Button size="small" color="warning" startIcon={<EyeOff size={15} />} onClick={() => setDialog({ kind: 'hide', review })}>
                          Ẩn
                        </Button>
                      )}
                      <Tooltip title="Xóa vĩnh viễn">
                        <IconButton size="small" color="error" onClick={() => setDialog({ kind: 'delete', review })} aria-label={`Xóa đánh giá của ${review.memberName}`}>
                          <Trash2 size={16} />
                        </IconButton>
                      </Tooltip>
                    </div>
                  </div>
                </div>
              </motion.li>
            ))}
          </motion.ul>
        ))}
      {reviews.data?.totalPages > 1 && (
        <div className="mt-6 flex justify-center">
          <Pagination shape="rounded" count={reviews.data.totalPages} page={reviews.data.page + 1} onChange={(_, next) => updateFilters({ page: String(next - 1) })} />
        </div>
      )}

      {dialog?.kind === 'view' && (
        <ReviewDetailDialog
          reviewId={dialog.review.id}
          onClose={() => setDialog(null)}
          onAction={(kind, review) => setDialog({ kind, review })}
          onDone={done}
        />
      )}
      {dialog?.kind === 'hide' && <HideReviewDialog review={dialog.review} onClose={() => setDialog(null)} onDone={done} />}
      {dialog?.kind === 'delete' && <DeleteReviewDialog review={dialog.review} onClose={() => setDialog(null)} onDone={done} />}
    </div>
  )
}
