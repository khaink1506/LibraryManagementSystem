import { Star } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { itemVariants } from '../../../lib/motion'
import { WishlistHeart } from '../../wishlist/components/WishlistButton'
import AvailabilityChip from './AvailabilityChip'
import BookCover from './BookCover'

function Rating({ book }) {
  if (!book.reviewCount) return <p className="mt-1.5 text-xs text-muted">Chưa có đánh giá</p>
  return (
    <p className="mt-1.5 flex items-center gap-1 text-xs text-muted" aria-label={`${book.avgRating} trên 5 sao, ${book.reviewCount} đánh giá`}>
      <Star size={13} className="fill-[#fdb022] text-[#fdb022]" aria-hidden="true" />
      <span className="tabular font-semibold text-fg">{Number(book.avgRating).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}</span>
      <span className="tabular">({book.reviewCount})</span>
    </p>
  )
}

// grid/row item: cover (heart on hover) + title + author + rating + availability; footer: optional extra controls
export default function BookCard({ book, className = '', footer }) {
  return (
    <motion.li variants={itemVariants} className={`group flex flex-col ${className}`}>
      <div className="relative">
        {/* the cover repeats the title link, so keep it out of the tab order */}
        <Link to={`/books/${book.id}`} tabIndex={-1} aria-hidden="true" className="block">
          <BookCover book={book} tilt className="aspect-[2/3] w-full" />
        </Link>
        <WishlistHeart book={book} />
      </div>
      <div className="mt-3 flex flex-1 flex-col">
        <Link to={`/books/${book.id}`} className="line-clamp-2 leading-snug font-semibold transition-colors hover:text-accent">
          {book.title}
        </Link>
        <p className="mt-0.5 truncate text-sm text-muted">{book.author}</p>
        <Rating book={book} />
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
