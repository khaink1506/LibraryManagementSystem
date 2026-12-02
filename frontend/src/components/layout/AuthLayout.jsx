import { ArrowLeft, Library } from 'lucide-react'
import { Link } from 'react-router'
import { bookApi } from '../../api/bookApi'
import { useApiData } from '../../api/useApiData'
import BookCover from '../../features/catalog/components/BookCover'
import Brand from './Brand'
import PageTransition from './PageTransition'
import ThemeToggle, { ICON_BUTTON } from './ThemeToggle'

const loadBooks = () => bookApi.search({ size: 3 })
// used until the catalog answers, or when it is empty
const FALLBACK_BOOKS = [{ title: 'Nhà giả kim' }, { title: 'Đắc nhân tâm' }, { title: 'Tuổi trẻ đáng giá bao nhiêu' }]

// position, tilt and float delay of each cover on the brand panel
const COVER_SPOTS = [
  { className: 'top-[16%] right-[12%] w-36 rotate-[8deg]', delay: '0s' },
  { className: 'top-[40%] right-[34%] w-32 -rotate-[6deg]', delay: '-2.5s' },
  { className: 'top-[52%] right-[6%] w-28 rotate-[4deg]', delay: '-5s' },
]

// the three moving blobs behind the brand panel and the mobile header strip
function Mesh() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="auth-blob top-[-15%] left-[-10%] bg-[#6366f1]" />
      <div className="auth-blob top-[30%] right-[-20%] bg-[#8b5cf6] [animation-delay:-6s]" />
      <div className="auth-blob bottom-[-25%] left-[20%] bg-[#ec4899] [animation-delay:-12s]" />
    </div>
  )
}

function BrandPanel() {
  const { data } = useApiData(loadBooks)
  const books = data?.content.length ? data.content : FALLBACK_BOOKS

  return (
    <aside className="relative hidden overflow-hidden bg-[#0b0d12] text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
      <Mesh />

      <Link to="/" className="relative flex w-fit items-center gap-2.5 rounded-control text-white no-underline">
        <span className="flex size-9 items-center justify-center rounded-[10px] bg-white/15 backdrop-blur">
          <Library size={18} strokeWidth={2.25} aria-hidden="true" />
        </span>
        <span className="text-[17px] font-bold tracking-tight">Thư viện</span>
      </Link>

      {/* decorative: the same books are in the catalog */}
      <div className="absolute inset-0 [perspective:1200px]" aria-hidden="true">
        {COVER_SPOTS.slice(0, books.length).map((spot, i) => (
          <div key={i} className={`auth-float absolute ${spot.className}`} style={{ animationDelay: spot.delay }}>
            <BookCover
              book={books[i]}
              className="aspect-[2/3] w-full ring-1 ring-white/15 [transform:rotateY(-18deg)_rotateX(6deg)] shadow-[0_30px_60px_rgb(0_0_0/0.45)]"
            />
          </div>
        ))}
      </div>

      <div className="relative max-w-md">
        <h2 className="text-5xl leading-[1.05] font-bold tracking-[-0.03em]">
          Thư viện của bạn,{' '}
          <span className="bg-gradient-to-r from-[#a5b4fc] via-[#c4b5fd] to-[#f9a8d4] bg-clip-text text-transparent">ở mọi nơi</span>
        </h2>
        <p className="mt-4 text-base text-white/70">Tìm sách, đặt mượn trước và theo dõi hạn trả, tất cả trong một nơi.</p>

        <figure className="mt-10 rounded-card border border-white/15 bg-white/10 p-5 backdrop-blur-md">
          <blockquote className="text-sm leading-relaxed text-white/90">
            “Đặt sách trên điện thoại, ghé quầy là có ngay. Mình không còn phải đi một chuyến mà về tay không.”
          </blockquote>
          <figcaption className="mt-4 flex items-center gap-3 text-sm">
            <span className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-[#f472b6] to-[#8b5cf6] font-semibold">
              MA
            </span>
            <span>
              <span className="block font-semibold">Minh Anh</span>
              <span className="text-white/60">Bạn đọc từ 2024</span>
            </span>
          </figcaption>
        </figure>
      </div>
    </aside>
  )
}

// /login, /register, /forgot-password: brand panel on the left (desktop only), form on the right
export default function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <BrandPanel />

      <div className="flex min-w-0 flex-col">
        {/* phones and tablets: gradient strip instead of the brand panel */}
        <div className="relative h-28 overflow-hidden bg-[#0b0d12] lg:hidden" aria-hidden="true">
          <Mesh />
        </div>

        <header className="flex items-center justify-between px-4 pt-4 sm:px-8">
          <div className="lg:hidden">
            <Brand />
          </div>
          <Link to="/" className={`${ICON_BUTTON} hidden w-auto gap-2 px-3 text-sm font-medium lg:inline-flex`}>
            <ArrowLeft size={16} aria-hidden="true" /> Về trang chủ
          </Link>
          <ThemeToggle />
        </header>

        <main id="main" className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-[400px]">
            <PageTransition />
          </div>
        </main>
      </div>
    </div>
  )
}
