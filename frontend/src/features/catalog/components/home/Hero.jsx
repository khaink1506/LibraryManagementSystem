import Button from '@mui/material/Button'
import { ArrowRight, Search } from 'lucide-react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router'
import { SHORTCUT_LABEL } from '../../../../components/layout/hotkeys'
import BookCover from '../BookCover'

const FALLBACK_BOOKS = [{ title: 'Nhà giả kim' }, { title: 'Sapiens' }, { title: 'Đắc nhân tâm' }]

// back to front: each cover moves more with the mouse than the one behind it (depth = pixels at the edge)
const STACK = [
  { depth: 10, className: 'left-[6%] top-[14%] w-[38%] -rotate-[10deg] opacity-90' },
  { depth: 22, className: 'right-[4%] top-[6%] w-[40%] rotate-[9deg]' },
  { depth: 36, className: 'left-[28%] top-[26%] w-[44%] -rotate-[2deg]' },
]

function Cover({ book, spot, mouseX, mouseY }) {
  const x = useTransform(mouseX, (v) => v * spot.depth)
  const y = useTransform(mouseY, (v) => v * spot.depth)
  return (
    <motion.div style={{ x, y }} className={`absolute ${spot.className}`}>
      <Link to={book.id ? `/books/${book.id}` : '/books'} tabIndex={-1} aria-hidden="true" className="block">
        <BookCover
          book={book}
          className="aspect-[2/3] w-full ring-1 ring-black/5 [transform:perspective(1000px)_rotateY(-16deg)_rotateX(5deg)] shadow-[0_28px_60px_rgb(15_23_42/0.28)]"
        />
      </Link>
    </motion.div>
  )
}

function CoverStack({ books }) {
  const reduceMotion = useReducedMotion()
  // -0.5..0.5 across the panel, smoothed by a spring
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const mouseX = useSpring(rawX, { stiffness: 120, damping: 20 })
  const mouseY = useSpring(rawY, { stiffness: 120, damping: 20 })
  const covers = STACK.map((spot, i) => ({ spot, book: books[i] ?? FALLBACK_BOOKS[i] }))

  function handleMove(event) {
    if (reduceMotion) return
    const box = event.currentTarget.getBoundingClientRect()
    rawX.set((event.clientX - box.left) / box.width - 0.5)
    rawY.set((event.clientY - box.top) / box.height - 0.5)
  }

  return (
    <div
      className="relative mx-auto aspect-[5/4] w-full max-w-[460px]"
      onMouseMove={handleMove}
      onMouseLeave={() => {
        rawX.set(0)
        rawY.set(0)
      }}
    >
      <div className="absolute inset-[12%] rounded-full bg-accent/25 blur-3xl" aria-hidden="true" />
      {covers.map(({ spot, book }, i) => (
        <Cover key={i} book={book} spot={spot} mouseX={mouseX} mouseY={mouseY} />
      ))}
    </div>
  )
}

export default function Hero({ books }) {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const formRef = useRef(null)
  const setVisible = useOutletContext()?.setHeroSearchVisible

  // layout effect: hide the header search before first paint so it does not flash
  useLayoutEffect(() => {
    if (!setVisible) return
    // header is h-16 (64px): the form counts as hidden once it slides under it
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: '-64px 0px 0px 0px',
    })
    setVisible(true)
    observer.observe(formRef.current)
    return () => {
      observer.disconnect()
      setVisible(false)
    }
  }, [setVisible])

  return (
    <section className="relative isolate -mx-4 -mt-8 overflow-hidden px-4 pt-12 pb-16 sm:-mx-6 sm:px-6 lg:pt-20 lg:pb-24">
      {/* soft radial glow + dot grid fading out at the edges */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_70%_30%,rgb(139_92_246/0.16),transparent_70%),radial-gradient(50%_50%_at_10%_10%,rgb(99_102_241/0.12),transparent_70%)]" />
      <div className="dot-grid absolute inset-0 -z-10" aria-hidden="true" />

      <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <span className="chip chip-sky">Tra cứu online · Mượn sách tại quầy</span>
          <h1 className="mt-5 text-[38px] leading-[1.05] font-extrabold tracking-[-0.035em] sm:text-[54px] lg:text-[60px]">
            Khám phá cuốn sách <span className="text-gradient">tuyệt vời tiếp theo</span>
          </h1>
          <p className="mt-5 max-w-xl text-muted sm:text-lg">
            Tra cứu kho sách của thư viện, đặt mượn chỉ với một cú nhấp và theo dõi hạn trả ở cùng một nơi.
          </p>

          <form
            ref={formRef}
            role="search"
            className="card mt-8 flex max-w-xl items-center gap-3 !rounded-full p-2 pl-5 focus-within:ring-2 focus-within:ring-accent/40"
            onSubmit={(event) => {
              event.preventDefault()
              const q = text.trim()
              navigate(q ? `/books?q=${encodeURIComponent(q)}` : '/books')
            }}
          >
            <Search size={20} className="shrink-0 text-muted" aria-hidden="true" />
            <input
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Tìm sách, tác giả, ISBN…"
              aria-label="Tìm theo tên sách, tác giả, ISBN"
              className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
            />
            <kbd className="hidden shrink-0 rounded-md border border-line bg-surface-2 px-2 py-1 font-sans text-xs text-muted sm:block" title="Mở tìm nhanh">
              {SHORTCUT_LABEL}
            </kbd>
            <Button type="submit" variant="contained" className="!shrink-0 !rounded-full" aria-label="Tìm kiếm">
              <ArrowRight size={18} aria-hidden="true" />
            </Button>
          </form>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button component={Link} to="/books" variant="contained" size="large" endIcon={<ArrowRight size={18} />}>
              Xem kho sách
            </Button>
          </div>
        </div>

        <CoverStack books={books} />
      </div>
    </section>
  )
}
