import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import MenuItem from '@mui/material/MenuItem'
import Switch from '@mui/material/Switch'
import TextField from '@mui/material/TextField'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router'
import { useApiData } from '../../../api/useApiData'
import { wishlistApi } from '../../../api/wishlistApi'
import PageHeader from '../../../components/PageHeader'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { listVariants } from '../../../lib/motion'
import { toast } from '../../../lib/toast'
import BookCard, { BookGridSkeleton } from '../../catalog/components/BookCard'
import QuickBorrowButton from '../../reservations/components/QuickBorrowButton'
import { loadReader } from '../../reservations/readerStatus'
import { clearWishlist } from '../wishlistSlice'

const GRID = 'grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5'

// "recent" keeps the server order (newest first); the others sort a copy in the browser
const SORTS = [
  { value: 'recent', label: 'Mới thêm' },
  { value: 'title', label: 'Tên A–Z', compare: (a, b) => a.book.title.localeCompare(b.book.title, 'vi') },
  { value: 'author', label: 'Tác giả', compare: (a, b) => a.book.author.localeCompare(b.book.author, 'vi') },
  { value: 'available', label: 'Còn sách trước', compare: (a, b) => b.book.availableCopies - a.book.availableCopies },
  { value: 'rating', label: 'Điểm cao', compare: (a, b) => Number(b.book.avgRating) - Number(a.book.avgRating) },
]

function HeartIllustration() {
  return (
    <svg viewBox="0 0 200 150" width="200" height="150" aria-hidden="true">
      <defs>
        <linearGradient id="wish-heart" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f472b6" />
          <stop offset="100%" stopColor="var(--accent-2)" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="134" rx="70" ry="8" fill="var(--line)" />
      {/* open book */}
      <path d="M40 118 Q70 104 100 118 Q130 104 160 118 V128 Q130 114 100 128 Q70 114 40 128 Z" fill="var(--surface-2)" stroke="var(--line)" strokeWidth="2" />
      <path d="M100 118 V128" stroke="var(--line)" strokeWidth="2" />
      {/* heart rising from the book */}
      <path
        d="M100 104 C72 86 56 70 56 52 C56 38 67 28 80 28 C89 28 96 33 100 40 C104 33 111 28 120 28 C133 28 144 38 144 52 C144 70 128 86 100 104 Z"
        fill="url(#wish-heart)"
      />
      <path d="M78 44 C74 46 71 50 71 55" stroke="white" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.5" />
      <circle cx="160" cy="36" r="4" fill="var(--accent)" opacity="0.5" />
      <circle cx="40" cy="62" r="3" fill="#f472b6" opacity="0.6" />
      <path d="M154 78 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" fill="var(--accent-2)" opacity="0.7" />
    </svg>
  )
}

function NotifySwitch({ entry }) {
  // local copy: flips at once, flips back if the call fails
  const [on, setOn] = useState(entry.notifyWhenAvailable)

  async function change(next) {
    setOn(next)
    try {
      await wishlistApi.setNotify(entry.book.id, next)
      if (next) toast.info('Chuông thông báo sẽ báo khi cuốn này có sách.')
    } catch {
      setOn(!next)
      toast.error('Không lưu được cài đặt thông báo. Vui lòng thử lại.')
    }
  }

  return (
    <FormControlLabel
      control={<Switch size="small" checked={on} onChange={(e) => change(e.target.checked)} />}
      label={<span className="text-xs text-muted">Báo khi có sách</span>}
      className="!-ml-1.5"
    />
  )
}

function ClearDialog({ count, onClose }) {
  const dispatch = useDispatch()
  const [submitting, setSubmitting] = useState(false)

  async function clear() {
    setSubmitting(true)
    try {
      await dispatch(clearWishlist()).unwrap()
      toast.success('Đã xóa toàn bộ danh sách yêu thích.')
      onClose()
    } catch {
      setSubmitting(false) // the thunk already showed the error
    }
  }

  return (
    <Dialog open onClose={submitting ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Xóa tất cả {count} cuốn?</DialogTitle>
      <DialogContent className="text-sm text-muted">Danh sách yêu thích và các cài đặt "Báo khi có sách" sẽ bị xóa. Không thể hoàn tác.</DialogContent>
      <DialogActions className="!px-6 !pb-5">
        <Button onClick={onClose} disabled={submitting}>
          Giữ lại
        </Button>
        <Button variant="contained" color="error" onClick={clear} disabled={submitting}>
          Xóa tất cả
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default function WishlistPage() {
  const loaded = useApiData(wishlistApi.list)
  const reader = useApiData(loadReader)
  const savedIds = useSelector((state) => state.wishlist.ids)
  const [sort, setSort] = useState('recent')
  const [clearing, setClearing] = useState(false)

  // un-hearting a card removes it from the shared ids: hide it here at once, and show it again on "Hoàn tác"
  const visible = loaded.data ? loaded.data.filter((entry) => !savedIds || savedIds.includes(entry.book.id)) : []
  const compare = SORTS.find((option) => option.value === sort).compare
  const entries = compare ? [...visible].sort(compare) : visible

  return (
    <div>
      <PageHeader
        title={`Sách yêu thích${loaded.data ? ` (${visible.length})` : ''}`}
        description="Những cuốn bạn đã lưu để đọc sau."
        actions={
          visible.length > 0 && (
            <>
              <TextField select size="small" label="Sắp xếp" className="min-w-40" value={sort} onChange={(e) => setSort(e.target.value)}>
                {SORTS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
              <Button color="error" onClick={() => setClearing(true)}>
                Xóa tất cả
              </Button>
            </>
          )
        }
      />
      {loaded.loading && <BookGridSkeleton count={10} className={GRID} />}
      {loaded.error && <ErrorState message={loaded.error.message} onRetry={loaded.reload} />}
      {loaded.data &&
        !loaded.loading &&
        (entries.length === 0 ? (
          <EmptyState
            illustration={<HeartIllustration />}
            title="Danh sách yêu thích đang trống"
            message="Bấm biểu tượng trái tim trên bìa sách để lưu lại những cuốn muốn đọc."
            action={
              <Button component={Link} to="/books" variant="contained">
                Xem kho sách
              </Button>
            }
          />
        ) : (
          <motion.ul key={sort} variants={listVariants} initial="hidden" animate="show" className={GRID}>
            {entries.map((entry) => (
              <BookCard
                key={entry.book.id}
                book={entry.book}
                footer={
                  <>
                    <QuickBorrowButton book={entry.book} reader={reader.data} onDone={reader.reload} />
                    {entry.book.availableCopies === 0 && <NotifySwitch entry={entry} />}
                  </>
                }
              />
            ))}
          </motion.ul>
        ))}
      {clearing && <ClearDialog count={visible.length} onClose={() => setClearing(false)} />}
    </div>
  )
}
