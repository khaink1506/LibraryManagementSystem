import { ArrowRight, BookMarked, Gem, HandCoins, TrendingUp } from 'lucide-react'
import { useCallback } from 'react'
import { Link } from 'react-router'
import { bookApi } from '../../../../api/bookApi'
import { fineApi } from '../../../../api/fineApi'
import { loanApi } from '../../../../api/loanApi'
import { useApiData } from '../../../../api/useApiData'
import ProgressRing from '../../../../components/ProgressRing'
import { daysUntil, formatDay } from '../../../loans/format'
import { formatMoney } from '../../../membership/format'
import BookCover from '../BookCover'

// newest first; 50 is the page cap and covers every active loan plus ~6 months of history for a normal reader
const loadLoans = () => loanApi.mine({ size: 50 })

const MONTHS = 6

// borrow counts for the last MONTHS calendar months, oldest first
function monthlyCounts(loans) {
  const now = new Date()
  return Array.from({ length: MONTHS }, (_, i) => {
    const month = new Date(now.getFullYear(), now.getMonth() - (MONTHS - 1 - i), 1)
    const count = loans.filter((loan) => {
      const borrowed = new Date(loan.borrowedAt)
      return borrowed.getFullYear() === month.getFullYear() && borrowed.getMonth() === month.getMonth()
    }).length
    return { label: `T${month.getMonth() + 1}`, count }
  })
}

function Tile({ to, className = '', children }) {
  return (
    <Link
      to={to}
      className={`card group relative flex flex-col overflow-hidden p-5 transition-[box-shadow,transform] hover:-translate-y-0.5 hover:shadow-lift ${className}`}
    >
      {children}
    </Link>
  )
}

function TileLabel({ icon: Icon, children }) {
  return (
    <p className="flex items-center gap-2 text-sm font-medium text-muted">
      <Icon size={16} aria-hidden="true" /> {children}
    </p>
  )
}

function DueSoonTile({ loan }) {
  const loadBook = useCallback(() => bookApi.get(loan.bookId), [loan.bookId])
  const book = useApiData(loadBook)
  const left = daysUntil(loan.dueDate)
  // loan length in days, from the borrow day to the due day
  const total = Math.max(1, daysUntil(loan.dueDate) - daysUntil(loan.borrowedAt.slice(0, 10)))
  const overdue = left < 0

  return (
    <Tile to="/me/loans" className="sm:col-span-2 lg:row-span-2">
      <TileLabel icon={BookMarked}>{overdue ? 'Đã quá hạn' : 'Sắp đến hạn trả'}</TileLabel>
      <div className="mt-5 flex flex-1 items-center gap-5">
        <BookCover book={book.data ?? { title: loan.bookTitle }} className="aspect-[2/3] w-24 shrink-0 sm:w-28" />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-lg leading-snug font-bold">{loan.bookTitle}</h3>
          {book.data && <p className="mt-0.5 truncate text-sm text-muted">{book.data.author}</p>}
          <p className={`mt-3 text-sm ${overdue ? 'font-semibold text-[#d92d20] dark:text-[#f97066]' : 'text-muted'}`}>
            Hạn trả {formatDay(loan.dueDate)}
          </p>
        </div>
        <ProgressRing
          value={overdue ? 0 : left / total}
          size={96}
          stroke={9}
          label={overdue ? `Quá hạn ${-left} ngày` : `Còn ${left} ngày`}
        >
          <span className={`tabular text-2xl leading-none font-bold ${overdue ? 'text-[#d92d20] dark:text-[#f97066]' : ''}`}>
            {Math.abs(left)}
          </span>
          <span className="mt-1 text-[11px] text-muted">{overdue ? 'ngày trễ' : 'ngày còn lại'}</span>
        </ProgressRing>
      </div>
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-accent">
        Xem sách đang mượn <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Tile>
  )
}

function NoLoanTile() {
  return (
    <Tile to="/books" className="justify-center sm:col-span-2 lg:row-span-2">
      <TileLabel icon={BookMarked}>Đang đọc</TileLabel>
      <h3 className="mt-4 text-xl font-bold">Bạn chưa mượn cuốn nào</h3>
      <p className="mt-1.5 text-sm text-muted">Chọn một cuốn trong kho sách và đặt mượn, rồi đến quầy để nhận.</p>
      <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-accent">
        Tìm sách ngay <ArrowRight size={15} aria-hidden="true" />
      </span>
    </Tile>
  )
}

function ActivityTile({ loans }) {
  const months = monthlyCounts(loans)
  const max = Math.max(1, ...months.map((m) => m.count))
  const total = months.reduce((sum, m) => sum + m.count, 0)

  return (
    <Tile to="/me/loans">
      <TileLabel icon={TrendingUp}>Hoạt động đọc</TileLabel>
      <p className="mt-2 text-sm">
        <span className="tabular text-2xl font-bold">{total}</span> <span className="text-muted">cuốn trong {MONTHS} tháng</span>
      </p>
      <div className="mt-auto flex h-16 items-end gap-1.5 pt-3" role="img" aria-label={months.map((m) => `${m.label}: ${m.count}`).join(', ')}>
        {months.map((m, i) => (
          <div key={m.label} className="flex flex-1 flex-col items-center gap-1">
            <span
              className={`w-full rounded-md ${i === MONTHS - 1 ? 'accent-gradient' : 'bg-accent/25'}`}
              style={{ height: `${Math.max(6, (m.count / max) * 44)}px` }}
            />
            <span className="text-[10px] text-muted">{m.label}</span>
          </div>
        ))}
      </div>
    </Tile>
  )
}

export function ReaderBentoSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2" aria-hidden="true">
      <div className="skeleton h-56 sm:col-span-2 lg:row-span-2 lg:h-auto" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="skeleton h-36" />
      ))}
    </div>
  )
}

// subscription: useApiData result the home page already loads for the upgrade banner
export default function ReaderBento({ subscription }) {
  const loans = useApiData(loadLoans)
  const fines = useApiData(fineApi.mine)

  if (loans.loading || fines.loading || subscription.loading) return <ReaderBentoSkeleton />
  // the bento is a shortcut panel: if a call fails, skip it rather than fill the home page with errors
  if (!loans.data || !fines.data) return null

  const active = loans.data.content.filter((loan) => loan.status === 'ACTIVE')
  const dueFirst = [...active].sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]
  const plan = subscription.data?.plan

  return (
    <section aria-labelledby="bento-title">
      <h2 id="bento-title" className="sr-only">
        Tổng quan của bạn
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2">
        {dueFirst ? <DueSoonTile loan={dueFirst} /> : <NoLoanTile />}

        <Tile to="/me/loans">
          <TileLabel icon={BookMarked}>Đang mượn</TileLabel>
          <p className="mt-auto pt-4">
            <span className="tabular text-[32px] leading-none font-bold">{active.length}</span>
            {plan && <span className="text-muted"> / {plan.maxActiveLoans} cuốn</span>}
          </p>
        </Tile>

        <Tile to="/me/fines">
          <TileLabel icon={HandCoins}>Tiền phạt</TileLabel>
          <p
            className={`tabular mt-auto pt-4 text-[26px] leading-none font-bold ${
              fines.data.unpaidTotalMinor > 0 ? 'text-[#d92d20] dark:text-[#f97066]' : ''
            }`}
          >
            {formatMoney(fines.data.unpaidTotalMinor)}
          </p>
          <p className="mt-1.5 text-xs text-muted">{fines.data.unpaidTotalMinor > 0 ? 'Chưa thanh toán' : 'Bạn không nợ khoản nào'}</p>
        </Tile>

        <Tile to="/plans">
          <TileLabel icon={Gem}>Gói hiện tại</TileLabel>
          <span className="accent-gradient mt-auto w-fit rounded-full px-3 py-1 text-sm font-bold text-white shadow-soft">
            {plan?.name ?? 'Chưa có gói'}
          </span>
          {plan && <p className="mt-2 text-xs text-muted">Mỗi lần mượn {plan.loanPeriodDays} ngày</p>}
        </Tile>

        <ActivityTile loans={loans.data.content} />
      </div>
    </section>
  )
}
