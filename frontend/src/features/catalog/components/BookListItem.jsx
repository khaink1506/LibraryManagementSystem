import { motion } from 'motion/react'
import { Link } from 'react-router'
import { itemVariants } from '../../../lib/motion'
import AvailabilityChip from './AvailabilityChip'
import BookCover from './BookCover'

// list-view row: cover, title, author, blurb and availability
export default function BookListItem({ book }) {
  return (
    <motion.li variants={itemVariants} className="card group flex gap-4 p-4 sm:gap-5">
      <div className="relative w-20 shrink-0 sm:w-24">
        <Link to={`/books/${book.id}`} tabIndex={-1} aria-hidden="true" className="block">
          <BookCover book={book} className="aspect-[2/3] w-full" />
        </Link>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <Link to={`/books/${book.id}`} className="line-clamp-2 text-[17px] leading-snug font-semibold transition-colors hover:text-accent">
          {book.title}
        </Link>
        <p className="mt-0.5 truncate text-sm text-muted">
          {book.author}
          {book.publishedYear && ` · ${book.publishedYear}`}
        </p>
        {book.blurb && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-fg/75 max-sm:hidden">{book.blurb}</p>}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
          <AvailabilityChip book={book} />
        </div>
      </div>
    </motion.li>
  )
}
