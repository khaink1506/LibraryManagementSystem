import { motion } from 'motion/react'
import { Link } from 'react-router'
import { itemVariants } from '../../../lib/motion'
import AvailabilityChip from './AvailabilityChip'
import BookCover from './BookCover'

// grid/row item: cover + title + author + availability; footer: optional extra controls
export default function BookCard({ book, className = '', footer }) {
  return (
    <motion.li variants={itemVariants} className={`group flex flex-col ${className}`}>
      <div className="relative">
        {/* the cover repeats the title link, so keep it out of the tab order */}
        <Link to={`/books/${book.id}`} tabIndex={-1} aria-hidden="true" className="block">
          <BookCover book={book} tilt className="aspect-[2/3] w-full" />
        </Link>
        {/* mouse and keyboard only; on touch screens tapping the cover already opens the book */}
        <div className="pointer-events-none absolute inset-x-2 bottom-2 hidden justify-center opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:flex">
          <Link
            to={`/books/${book.id}`}
            aria-label={`Xem chi tiết ${book.title}`}
            className="pointer-events-auto rounded-full bg-surface px-3.5 py-1.5 text-sm font-semibold text-fg shadow-lift hover:text-accent"
          >
            Xem chi tiết
          </Link>
        </div>
      </div>
      <div className="mt-3 flex flex-1 flex-col">
        <Link to={`/books/${book.id}`} className="line-clamp-2 leading-snug font-semibold transition-colors hover:text-accent">
          {book.title}
        </Link>
        <p className="mt-0.5 truncate text-sm text-muted">{book.author}</p>
        <div className="mt-auto pt-2.5">
          <AvailabilityChip book={book} />
        </div>
        {footer && <div className="mt-3 flex flex-col items-start gap-2">{footer}</div>}
      </div>
    </motion.li>
  )
}

export function BookGridSkeleton({ count = 12, className = 'grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6' }) {
  return (
    <ul className={className} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <div className="skeleton aspect-[2/3] w-full" />
          <div className="skeleton mt-3 h-4 w-4/5" />
          <div className="skeleton mt-2 h-3 w-1/2" />
        </li>
      ))}
    </ul>
  )
}
