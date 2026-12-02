import { Heart } from 'lucide-react'
import { motion } from 'motion/react'
import { useDispatch, useSelector } from 'react-redux'
import { isInWishlist, toggleWishlist } from '../wishlistSlice'

// heart that "pops" every time it is filled
function PoppingHeart({ saved, size }) {
  return (
    <motion.span
      key={String(saved)}
      initial={{ scale: saved ? 0.3 : 1 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 600, damping: 12 }}
      className="flex"
    >
      <Heart size={size} className={saved ? 'fill-[#f04438] text-[#f04438]' : 'text-muted'} aria-hidden="true" />
    </motion.span>
  )
}

// labelled button on the book detail page; shown to signed-in readers only
export default function WishlistButton({ bookId }) {
  const dispatch = useDispatch()
  const saved = useSelector(isInWishlist(bookId))
  if (saved === null) return null

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={() => dispatch(toggleWishlist(bookId))}
      aria-pressed={saved}
      className="inline-flex h-[42px] items-center gap-2 rounded-control border border-line bg-surface px-4 text-sm font-semibold transition-colors hover:bg-surface-2"
    >
      <PoppingHeart saved={saved} size={18} />
      {saved ? 'Đã yêu thích' : 'Yêu thích'}
    </motion.button>
  )
}

// round icon button over a book cover: visible on hover/focus, always on touch screens and once saved
export function WishlistHeart({ book }) {
  const dispatch = useDispatch()
  const saved = useSelector(isInWishlist(book.id))
  if (saved === null) return null

  return (
    <button
      type="button"
      onClick={() => dispatch(toggleWishlist(book.id))}
      aria-pressed={saved}
      aria-label={`${saved ? 'Bỏ' : 'Thêm'} ${book.title} ${saved ? 'khỏi' : 'vào'} yêu thích`}
      className={`absolute top-2 right-2 flex size-9 items-center justify-center rounded-full bg-[var(--glass)] shadow-soft backdrop-blur-md transition-opacity focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100 ${
        saved ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <PoppingHeart saved={saved} size={17} />
    </button>
  )
}
