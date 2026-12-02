import { BookOpen } from 'lucide-react'
import { useState } from 'react'

// stable hue per title, so a book without a cover always gets the same generated one
function hueOf(text = '') {
  let hash = 0
  for (const char of text) hash = (hash * 31 + char.codePointAt(0)) % 360
  return hash
}

// tilt: slight 3D tilt when an ancestor with the `group` class is hovered; small: thumbnail without the title text
export default function BookCover({ book, className = '', tilt = false, small = false }) {
  const [broken, setBroken] = useState(false)
  const base = `overflow-hidden ${small ? 'rounded-md' : 'rounded-[12px]'} shadow-soft ${
    tilt ? 'transition-transform duration-300 ease-out group-hover:[transform:perspective(900px)_rotateY(-9deg)_rotateX(2deg)_translateY(-4px)] group-hover:shadow-lift' : ''
  } ${className}`

  if (book.coverUrl && !broken) {
    return (
      <img
        src={book.coverUrl}
        alt={`Bìa sách ${book.title}`}
        loading="lazy"
        onError={() => setBroken(true)}
        className={`bg-surface-2 object-cover ${base}`}
      />
    )
  }

  const hue = hueOf(book.title)
  const gradient = `linear-gradient(160deg, hsl(${hue} 65% 58%), hsl(${(hue + 40) % 360} 60% 38%))`
  if (small) {
    return (
      <div className={`flex items-center justify-center text-white ${base}`} style={{ backgroundImage: gradient }} aria-hidden="true">
        <BookOpen size={14} className="opacity-85" />
      </div>
    )
  }
  return (
    <div
      className={`relative flex flex-col justify-between p-3.5 text-white ${base}`}
      style={{ backgroundImage: gradient }}
      aria-hidden="true"
    >
      {/* spine highlight */}
      <span className="absolute inset-y-0 left-0 w-2 bg-white/15" />
      <BookOpen size={18} className="opacity-80" />
      <span className="line-clamp-4 text-[13px] leading-snug font-bold tracking-tight">{book.title}</span>
    </div>
  )
}
