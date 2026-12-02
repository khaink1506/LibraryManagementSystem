import Dialog from '@mui/material/Dialog'
import Rating from '@mui/material/Rating'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import { ArrowLeft, ChevronRight, Maximize2, Share2, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useCallback, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useParams, useSearchParams } from 'react-router'
import { bookApi } from '../../../api/bookApi'
import { genreApi } from '../../../api/genreApi'
import { useApiData } from '../../../api/useApiData'
import { ErrorState } from '../../../components/StatusStates'
import { toast } from '../../../lib/toast'
import { hasRole } from '../../auth/roles'
import ReserveButton from '../../reservations/components/ReserveButton'
import { loadReader, noReader } from '../../reservations/readerStatus'
import ReviewSection from '../../reviews/components/ReviewSection'
import WishlistButton from '../../wishlist/components/WishlistButton'
import BookCover from '../components/BookCover'
import BookRow from '../components/home/BookRow'
import { genrePath } from '../genreOptions'

const noBooks = () => Promise.resolve({ content: [] })

function BackLink() {
  return (
    <Link to="/books" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-fg">
      <ArrowLeft size={16} aria-hidden="true" />
      Kho sách
    </Link>
  )
}

function DetailSkeleton() {
  return (
    <div className="mt-6 grid gap-8 md:grid-cols-[300px_1fr] lg:grid-cols-[360px_1fr] lg:gap-14" aria-hidden="true">
      <div className="skeleton mx-auto aspect-[2/3] w-56 md:w-full" />
      <div className="space-y-4">
        <div className="skeleton h-6 w-48" />
        <div className="skeleton h-12 w-3/4" />
        <div className="skeleton h-5 w-1/3" />
        <div className="skeleton h-20 w-full" />
        <div className="skeleton h-24 w-full" />
        <div className="skeleton h-11 w-64" />
      </div>
    </div>
  )
}

function CoverZoom({ book }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group relative mx-auto block w-56 cursor-zoom-in md:w-full"
        aria-label={`Phóng to bìa sách ${book.title}`}
      >
        <BookCover book={book} tilt className="aspect-[2/3] w-full" />
        <span className="absolute right-3 bottom-3 flex size-9 items-center justify-center rounded-full bg-[var(--glass)] text-fg opacity-0 shadow-soft backdrop-blur-md transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          <Maximize2 size={16} aria-hidden="true" />
        </span>
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth={false}
        slotProps={{ paper: { className: '!overflow-visible !border-0 !bg-transparent !shadow-none' } }}
      >
        <div className="relative">
          <BookCover book={book} className="aspect-[2/3] w-[min(440px,80vw)]" />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute -top-3 -right-3 flex size-9 items-center justify-center rounded-full bg-surface text-fg shadow-lift"
            aria-label="Đóng"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </Dialog>
    </>
  )
}

// deepest genre as a breadcrumb (Văn học › Giả tưởng); genres outside that path as extra chips
function GenreBreadcrumb({ genres, tree }) {
  const paths = genres.map((genre) => {
    const path = tree ? genrePath(tree, genre.id) : []
    return path.length > 0 ? path : [genre]
  })
  const main = paths.reduce((longest, path) => (path.length > longest.length ? path : longest), [])
  const extra = genres.filter((genre) => !main.some((step) => step.id === genre.id))
  const chip =
    'rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-muted transition-colors hover:border-accent/40 hover:text-accent'

  return (
    <nav aria-label="Thể loại" className="flex flex-wrap items-center gap-1.5">
      {main.map((step, i) => (
        <span key={step.id} className="flex items-center gap-1.5">
          {i > 0 && <ChevronRight size={14} className="text-muted" aria-hidden="true" />}
          <Link to={`/books?genreId=${step.id}`} className={chip}>
            {step.name}
          </Link>
        </span>
      ))}
      {extra.map((genre) => (
        <Link key={genre.id} to={`/books?genreId=${genre.id}`} className={`${chip} ml-1.5`}>
          {genre.name}
        </Link>
      ))}
    </nav>
  )
}

function AvailabilityBox({ book }) {
  if (book.availableCopies > 0) {
    const percent = Math.round((book.availableCopies / book.totalCopies) * 100)
    return (
      <div className="rounded-control border border-line bg-surface p-4">
        <p className="flex items-center justify-between text-sm">
          <span className="font-semibold text-[#079455] dark:text-[#47cd89]">Còn sách</span>
          <span className="tabular text-muted">
            Còn <strong className="text-fg">{book.availableCopies}</strong>/{book.totalCopies} bản
          </span>
        </p>
        <div
          className="mt-2.5 h-2 overflow-hidden rounded-full bg-surface-2"
          role="progressbar"
          aria-valuenow={book.availableCopies}
          aria-valuemin={0}
          aria-valuemax={book.totalCopies}
          aria-label="Số bản còn trên kệ"
        >
          <motion.div
            className="h-full rounded-full bg-[#079455] dark:bg-[#47cd89]"
            initial={{ width: 0 }}
            animate={{ width: `${percent}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />
        </div>
      </div>
    )
  }
  return (
    <div className="rounded-control border border-[#d92d20]/25 bg-[#d92d20]/5 p-4 text-sm">
      <p className="font-semibold text-[#d92d20] dark:text-[#f97066]">Hết sách</p>
      <p className="mt-0.5 text-muted">
        {book.waitingCount > 0 ? `${book.waitingCount} người đang chờ trong hàng đợi.` : 'Chưa có ai chờ, đặt trước để đứng đầu hàng đợi.'}
      </p>
    </div>
  )
}

function ShareButton({ book }) {
  async function share() {
    const url = window.location.href
    // phones: the system share sheet; desktops: copy the link
    if (navigator.share) {
      try {
        await navigator.share({ title: book.title, text: `${book.title} – ${book.author}`, url })
      } catch {
        // the reader closed the share sheet
      }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Đã chép link sách.')
    } catch {
      toast.error('Không chép được link. Hãy chép từ thanh địa chỉ.')
    }
  }
  return (
    <button
      type="button"
      onClick={share}
      className="inline-flex size-[42px] items-center justify-center rounded-control border border-line bg-surface text-muted transition-colors hover:bg-surface-2 hover:text-fg"
      aria-label="Chia sẻ"
    >
      <Share2 size={18} aria-hidden="true" />
    </button>
  )
}

function InfoGrid({ items, className = '' }) {
  return (
    <dl className={`grid grid-cols-2 gap-3 ${className}`}>
      {items.map(([label, value]) => (
        <div key={label} className="rounded-control border border-line bg-surface p-3.5">
          <dt className="text-xs text-muted">{label}</dt>
          <dd className="tabular mt-1 truncate font-semibold" title={String(value)}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export default function BookDetailPage() {
  const { id } = useParams()
  const user = useSelector((state) => state.auth.user)
  const isReader = hasRole(user, 'MEMBER')
  // ?tab=reviews opens the reviews straight away (the "Viết đánh giá" link of the loan history)
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState(() => (['description', 'details', 'reviews'].includes(searchParams.get('tab')) ? searchParams.get('tab') : 'description'))
  const tabsRef = useRef(null)

  const load = useCallback(() => bookApi.get(id), [id])
  const { data: book, error, loading, reload } = useApiData(load)
  const reader = useApiData(isReader ? loadReader : noReader)
  const genres = useApiData(genreApi.tree)
  // similar = same genre as the book's first genre; the book itself is filtered out below
  const genreId = book?.genres[0]?.id
  const loadSimilar = useCallback(() => (genreId ? bookApi.search({ genreId, size: 13 }) : noBooks()), [genreId])
  const similar = useApiData(loadSimilar)

  // a reload after a review keeps the page on screen instead of flashing the skeleton
  if (loading && !book) {
    return (
      <div>
        <BackLink />
        <DetailSkeleton />
      </div>
    )
  }
  if (error && !book) {
    return (
      <div>
        <BackLink />
        <ErrorState message={error.code === 'RESOURCE_NOT_FOUND' ? 'Không tìm thấy sách.' : error.message} onRetry={reload} />
      </div>
    )
  }

  const meta = [
    ['ISBN', book.isbn],
    ['Nhà xuất bản', book.publisher],
    ['Năm xuất bản', book.publishedYear],
    ['Ngôn ngữ', book.language],
  ].filter(([, value]) => value)
  const copies = [
    ['Tổng số bản', book.totalCopies],
    ['Còn trên kệ', book.availableCopies],
    ['Đang giữ cho người đặt', book.onHoldCopies],
    ['Đang cho mượn', book.borrowedCopies],
    ['Người đang chờ', book.waitingCount],
  ]
  const similarBooks = (similar.data?.content ?? []).filter((other) => other.id !== book.id).slice(0, 12)

  function showReviews() {
    setTab('reviews')
    tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function afterReserve() {
    reload()
    reader.reload()
  }

  return (
    <div>
      <BackLink />
      <section className="mt-6 grid gap-8 md:grid-cols-[300px_1fr] lg:grid-cols-[360px_1fr] lg:gap-14">
        <div>
          <CoverZoom book={book} />
        </div>

        <div className="min-w-0">
          {book.genres.length > 0 && <GenreBreadcrumb genres={book.genres} tree={genres.data} />}
          <h1 className="mt-4 text-[30px] leading-[1.1] font-extrabold tracking-[-0.03em] sm:text-[40px]">{book.title}</h1>
          <Link to={`/books?q=${encodeURIComponent(book.author)}`} className="mt-2 inline-block text-lg text-muted transition-colors hover:text-accent">
            {book.author}
          </Link>

          <button type="button" onClick={showReviews} className="mt-4 flex items-center gap-2 rounded-control text-left">
            <Rating value={Number(book.avgRating ?? 0)} precision={0.1} readOnly size="small" aria-hidden="true" />
            <span className="tabular text-sm text-muted">
              {book.reviewCount > 0
                ? `${Number(book.avgRating).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} (${book.reviewCount} đánh giá)`
                : 'Chưa có đánh giá'}
            </span>
          </button>

          {meta.length > 0 && <InfoGrid items={meta} className="mt-6 lg:grid-cols-4" />}

          <div className="mt-6 flex max-w-xl flex-col gap-4">
            <AvailabilityBox book={book} />
            {/* visitors: undefined (sign-in button); readers: null while loading, then their plan and open items */}
            <ReserveButton book={book} reader={isReader ? reader.data : undefined} onReserved={afterReserve}>
              <WishlistButton bookId={book.id} />
              <ShareButton book={book} />
            </ReserveButton>
          </div>
        </div>
      </section>

      <section ref={tabsRef} className="mt-14 scroll-mt-24">
        <Tabs value={tab} onChange={(_, next) => setTab(next)} variant="scrollable" allowScrollButtonsMobile className="border-b border-line">
          <Tab value="description" label="Giới thiệu" />
          <Tab value="details" label="Chi tiết" />
          <Tab value="reviews" label={`Đánh giá (${book.reviewCount})`} />
        </Tabs>
        <div className="pt-8">
          {tab === 'description' &&
            (book.description ? (
              <p className="max-w-3xl leading-8 whitespace-pre-line text-fg/85">{book.description}</p>
            ) : (
              <p className="text-muted">Cuốn sách này chưa có phần giới thiệu.</p>
            ))}
          {tab === 'details' && (
            <div className="flex max-w-3xl flex-col gap-6">
              {meta.length > 0 && <InfoGrid items={meta} className="sm:grid-cols-4" />}
              {book.genres.length > 0 && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold">Thể loại</h3>
                  <p className="text-muted">{book.genres.map((genre) => genre.name).join(', ')}</p>
                </div>
              )}
              <div>
                <h3 className="mb-2 text-sm font-semibold">Tình trạng các bản sách</h3>
                <InfoGrid items={copies} className="sm:grid-cols-5" />
              </div>
            </div>
          )}
          {tab === 'reviews' && <ReviewSection book={book} onChanged={reload} />}
        </div>
      </section>

      {similarBooks.length > 0 && (
        <div className="mt-16">
          <BookRow
            id="similar-title"
            title="Sách tương tự"
            subtitle="Cùng thể loại với cuốn bạn đang xem."
            books={similarBooks}
            to={`/books?genreId=${genreId}`}
          />
        </div>
      )}
    </div>
  )
}
