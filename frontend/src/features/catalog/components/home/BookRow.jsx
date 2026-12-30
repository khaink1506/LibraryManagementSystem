import { ChevronLeft, ChevronRight } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef } from 'react'
import { Link } from 'react-router'
import { listVariants } from '../../../../lib/motion'
import BookCard, { BookGridSkeleton } from '../BookCard'

const ARROW =
  'flex size-9 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-soft transition-colors hover:text-fg active:scale-[0.96]'

export function SectionHeading({ id, title, subtitle, to, linkLabel = 'Xem tất cả', children }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 id={id} className="text-[22px] font-bold tracking-[-0.02em]">
          {title}
        </h2>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {to && (
          <Link to={to} className="mr-1 hidden text-sm font-semibold text-accent hover:underline sm:block">
            {linkLabel}
          </Link>
        )}
        {children}
      </div>
    </div>
  )
}

const GRID = 'grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-6'

// horizontally scrolling row of book cards; the arrows scroll by about one screen of cards.
// grid: every card visible in a wrapping grid instead, skeletonCount placeholders while loading
export default function BookRow({ id, title, subtitle, to, books, loading, grid = false, skeletonCount = 6 }) {
  const scroller = useRef(null)
  const scroll = (direction) => scroller.current?.scrollBy({ left: direction * scroller.current.clientWidth * 0.85, behavior: 'smooth' })

  return (
    <section aria-labelledby={id}>
      <SectionHeading id={id} title={title} subtitle={subtitle} to={to}>
        {!grid && (
          <>
            <button type="button" className={ARROW} onClick={() => scroll(-1)} aria-label={`Cuộn ${title} sang trái`}>
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button type="button" className={ARROW} onClick={() => scroll(1)} aria-label={`Cuộn ${title} sang phải`}>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </>
        )}
      </SectionHeading>

      {loading && grid ? (
        <BookGridSkeleton count={skeletonCount} className={GRID} />
      ) : loading ? (
        <div className="flex gap-5 overflow-hidden" aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="w-40 shrink-0 sm:w-44">
              <div className="skeleton aspect-[2/3] w-full" />
              <div className="skeleton mt-3 h-4 w-4/5" />
              <div className="skeleton mt-2 h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : grid ? (
        <motion.ul variants={listVariants} initial="hidden" whileInView="show" viewport={{ once: true, amount: 'some' }} className={GRID}>
          {books.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </motion.ul>
      ) : (
        <motion.ul
          ref={scroller}
          variants={listVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          // negative margin + padding: card shadows and the hover lift are not clipped by the scroll box
          className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pt-1 pb-4 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 [&::-webkit-scrollbar]:hidden"
        >
          {books.map((book) => (
            <BookCard key={book.id} book={book} className="w-40 shrink-0 snap-start sm:w-44" />
          ))}
        </motion.ul>
      )}
    </section>
  )
}
