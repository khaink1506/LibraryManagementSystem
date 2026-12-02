import {
  Atom,
  BookHeart,
  BookOpen,
  Brain,
  Briefcase,
  Cpu,
  Feather,
  Globe,
  Landmark,
  Palette,
  Rocket,
  Smile,
} from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { itemVariants, listVariants } from '../../../../lib/motion'
import { SectionHeading } from './BookRow'

// first keyword found in the (lower-case) genre name picks the icon
const ICON_RULES = [
  [['thiếu nhi', 'trẻ em', 'thieu nhi'], Smile],
  [['khoa học viễn tưởng', 'viễn tưởng', 'giả tưởng'], Rocket],
  [['tin học', 'công nghệ', 'lập trình', 'máy tính'], Cpu],
  [['khoa học', 'vật lý', 'hóa', 'sinh học'], Atom],
  [['lịch sử', 'chính trị'], Landmark],
  [['kinh tế', 'kinh doanh', 'quản trị', 'tài chính'], Briefcase],
  [['tâm lý', 'kỹ năng', 'triết'], Brain],
  [['nghệ thuật', 'âm nhạc', 'hội họa'], Palette],
  [['thơ'], Feather],
  [['tình cảm', 'lãng mạn'], BookHeart],
  [['du lịch', 'địa lý', 'ngoại ngữ'], Globe],
]

// gradient per tile position; dark text never sits on them, only white
const TILE_COLORS = [
  'from-[#6366f1] to-[#8b5cf6]',
  'from-[#ec4899] to-[#f43f5e]',
  'from-[#0ea5e9] to-[#6366f1]',
  'from-[#10b981] to-[#0d9488]',
  'from-[#f59e0b] to-[#ea580c]',
  'from-[#8b5cf6] to-[#d946ef]',
  'from-[#14b8a6] to-[#0284c7]',
  'from-[#f43f5e] to-[#f97316]',
]

function iconFor(name) {
  const lower = name.toLowerCase()
  return ICON_RULES.find(([words]) => words.some((word) => lower.includes(word)))?.[1] ?? BookOpen
}

// the 8 biggest top-level genres; sub-genres fill in when there are fewer than 8 top-level ones
function pickGenres(tree) {
  const bySize = (a, b) => b.bookCount - a.bookCount
  const roots = [...tree].sort(bySize)
  const children = tree.flatMap((node) => node.children).sort(bySize)
  return [...roots, ...children].slice(0, 8)
}

export default function GenreTiles({ tree }) {
  const genres = pickGenres(tree)
  if (genres.length === 0) return null

  return (
    <section aria-labelledby="genres-title" id="the-loai" className="scroll-mt-24">
      <SectionHeading id="genres-title" title="Khám phá theo thể loại" subtitle="Chọn một chủ đề để xem tất cả sách thuộc thể loại đó." to="/books" />
      <motion.ul
        variants={listVariants}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.2 }}
        className="grid grid-cols-2 gap-4 md:grid-cols-4"
      >
        {genres.map((genre, i) => {
          const Icon = iconFor(genre.name)
          return (
            <motion.li key={genre.id} variants={itemVariants}>
              <Link
                to={`/books?genreId=${genre.id}`}
                className={`group relative flex h-32 flex-col justify-between overflow-hidden rounded-card bg-gradient-to-br p-4 text-white shadow-soft transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-lift sm:h-36 sm:p-5 ${TILE_COLORS[i % TILE_COLORS.length]}`}
              >
                <Icon
                  size={84}
                  strokeWidth={1.25}
                  className="absolute -right-3 -bottom-3 opacity-20 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                  aria-hidden="true"
                />
                <span className="flex size-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span>
                  <span className="block truncate font-bold">{genre.name}</span>
                  <span className="tabular text-sm text-white/80">{genre.bookCount} cuốn</span>
                </span>
              </Link>
            </motion.li>
          )
        })}
      </motion.ul>
    </section>
  )
}
