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
import { pickGenres } from './pickGenres'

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

// tint per tile position, light enough for the normal text colour in both themes
const TILE_COLORS = [
  'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300',
  'bg-pink-500/10 text-pink-600 dark:text-pink-300',
  'bg-sky-500/10 text-sky-600 dark:text-sky-300',
  'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
  'bg-amber-500/10 text-amber-600 dark:text-amber-300',
  'bg-violet-500/10 text-violet-600 dark:text-violet-300',
  'bg-teal-500/10 text-teal-600 dark:text-teal-300',
  'bg-rose-500/10 text-rose-600 dark:text-rose-300',
]

function iconFor(name) {
  const lower = name.toLowerCase()
  return ICON_RULES.find(([words]) => words.some((word) => lower.includes(word)))?.[1] ?? BookOpen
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
                className={`group relative flex h-36 flex-col justify-between overflow-hidden rounded-card p-4 shadow-soft transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-lift sm:h-40 sm:p-5 ${TILE_COLORS[i % TILE_COLORS.length]}`}
              >
                <Icon
                  size={84}
                  strokeWidth={1.25}
                  className="absolute -right-3 -bottom-3 opacity-20 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                  aria-hidden="true"
                />
                <span className="flex size-10 items-center justify-center rounded-xl bg-current/10">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span>
                  <span className="line-clamp-2 pr-12 leading-snug font-bold break-words text-fg">{genre.name}</span>
                  <span className="tabular text-sm text-muted">{genre.bookCount} cuốn</span>
                </span>
              </Link>
            </motion.li>
          )
        })}
      </motion.ul>
    </section>
  )
}
