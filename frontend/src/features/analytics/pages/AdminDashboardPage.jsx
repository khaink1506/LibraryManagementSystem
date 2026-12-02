import Button from '@mui/material/Button'
import Pagination from '@mui/material/Pagination'
import Popover from '@mui/material/Popover'
import TextField from '@mui/material/TextField'
import { AlarmClock, BellRing, BookCopy, BookMarked, CalendarRange, Wallet } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router'
import { analyticsApi } from '../../../api/analyticsApi'
import { toApiError } from '../../../api/errors'
import { genreApi } from '../../../api/genreApi'
import { useApiData } from '../../../api/useApiData'
import DataTable, { TableSkeleton } from '../../../components/DataTable'
import Segmented from '../../../components/Segmented'
import StatusChip from '../../../components/StatusChip'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { toast } from '../../../lib/toast'
import BookCover from '../../catalog/components/BookCover'
import { formatDay } from '../../loans/format'
import { formatMoney } from '../../membership/format'
import { ChartCard, DonutChart, KpiCard, RankedBars, TrendChart } from '../components/Charts'

const MAX_DAYS = 366
const MONTHLY_AFTER_DAYS = 60
const DAY_MS = 86_400_000

// yyyy-mm-dd of a local Date
const iso = (date) => date.toLocaleDateString('en-CA')

function presetRange(preset) {
  const today = new Date()
  const start = new Date(today)
  if (preset === '7') start.setDate(today.getDate() - 6)
  else if (preset === '30') start.setDate(today.getDate() - 29)
  else start.setMonth(0, 1) // "year": from January 1st
  return { from: iso(start), to: iso(today) }
}

function greeting() {
  const hour = new Date().getHours()
  if (hour < 11) return 'Chào buổi sáng'
  if (hour < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

const TODAY_ISO = iso(new Date())
const TODAY = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

// skeleton while loading, error card on failure, otherwise children(data)
function Section({ data, skeleton, children }) {
  if (data.loading && !data.data) return skeleton
  if (data.error) return <ErrorState message={data.error.message} onRetry={data.reload} />
  return data.data ? children(data.data) : null
}

// sums the daily points into one point per month ("yyyy-mm")
function byMonth(days) {
  const months = new Map()
  for (const day of days) {
    const key = day.date.slice(0, 7)
    const month = months.get(key) ?? { date: key, borrowed: 0, returned: 0 }
    month.borrowed += day.borrowed
    month.returned += day.returned
    months.set(key, month)
  }
  return [...months.values()]
}

function RangePicker({ preset, range, onPreset, onCustom }) {
  const [anchor, setAnchor] = useState(null)
  const [draft, setDraft] = useState(range)
  const length = (new Date(draft.to) - new Date(draft.from)) / DAY_MS + 1
  const error = !draft.from || !draft.to ? 'Chọn đủ hai ngày' : draft.from > draft.to ? '"Từ" phải trước "Đến"' : length > MAX_DAYS ? 'Tối đa 1 năm' : null

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          id="dashboard-range"
          label="Khoảng thời gian"
          value={preset}
          onChange={onPreset}
          options={[
            { value: '7', label: '7 ngày' },
            { value: '30', label: '30 ngày' },
            { value: 'year', label: 'Năm nay' },
          ]}
        />
        {/* custom range: its own button, so the whole button opens the picker and reads as one control */}
        <Button
          variant={preset === 'custom' ? 'contained' : 'outlined'}
          startIcon={<CalendarRange size={16} />}
          aria-haspopup="dialog"
          onClick={(e) => {
            setDraft(range)
            setAnchor(e.currentTarget)
          }}
        >
          {preset === 'custom' ? `${formatDay(range.from)} – ${formatDay(range.to)}` : 'Tùy chọn'}
        </Button>
      </div>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { className: 'mt-2 w-72 !rounded-2xl p-4', elevation: 1 } }}
      >
        <div className="flex flex-col gap-3">
          <TextField
            type="date"
            size="small"
            label="Từ ngày"
            value={draft.from}
            onChange={(e) => setDraft({ ...draft, from: e.target.value })}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            type="date"
            size="small"
            label="Đến ngày"
            value={draft.to}
            onChange={(e) => setDraft({ ...draft, to: e.target.value })}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: TODAY_ISO } }}
            error={Boolean(error)}
            helperText={error}
          />
          <Button
            variant="contained"
            disabled={Boolean(error)}
            onClick={() => {
              onCustom(draft)
              setAnchor(null)
            }}
          >
            Áp dụng
          </Button>
        </div>
      </Popover>
    </>
  )
}

const formatTime = (instant) => new Date(instant).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })

function RemindButton({ loan, onReminded }) {
  const [busy, setBusy] = useState(false)
  const reminded = loan.lastRemindedAt && Date.parse(loan.lastRemindedAt) > Date.parse(loan.loadedAt) - DAY_MS
  if (reminded) {
    return <span className="text-xs text-muted">Đã nhắc lúc {formatTime(loan.lastRemindedAt)}</span>
  }
  return (
    <Button
      size="small"
      variant="outlined"
      startIcon={<BellRing size={15} />}
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          await analyticsApi.remind(loan.loanId)
          toast.success(`Đã nhắc ${loan.userName} trả “${loan.bookTitle}”.`)
          onReminded()
        } catch (apiError) {
          toast.error(toApiError(apiError).message)
          setBusy(false)
        }
      }}
    >
      Nhắc trả
    </Button>
  )
}

function OverdueTable() {
  const [page, setPage] = useState(0)
  // loadedAt: when the rows were read, so "reminded in the last 24 h" is computed without reading the clock in render
  const load = useCallback(
    () => analyticsApi.overdueLoans({ page, size: 5 }).then((data) => ({ ...data, loadedAt: new Date().toISOString() })),
    [page],
  )
  const overdue = useApiData(load)

  return (
    <ChartCard title="Sách quá hạn" description="Lâu nhất trước. Bạn đọc nhận lời nhắc trên chuông thông báo.">
      <Section data={overdue} skeleton={<TableSkeleton rows={4} />}>
        {(data) =>
          data.content.length === 0 ? (
            <EmptyState icon={AlarmClock} message="Không có sách nào quá hạn." />
          ) : (
            <>
              <DataTable
                caption="Sách quá hạn"
                rowKey={(row) => row.loanId}
                rows={data.content.map((row) => ({ ...row, loadedAt: data.loadedAt }))}
                columns={[
                  {
                    key: 'member',
                    header: 'Bạn đọc',
                    render: (row) => (
                      <span className="block min-w-0">
                        <span className="block truncate font-semibold">{row.userName}</span>
                        <span className="block truncate text-xs text-muted">{row.userEmail}</span>
                      </span>
                    ),
                  },
                  { key: 'book', header: 'Sách', render: (row) => <span className="line-clamp-2">{row.bookTitle}</span> },
                  { key: 'due', header: 'Hạn trả', render: (row) => <span className="tabular">{formatDay(row.dueDate)}</span> },
                  { key: 'days', header: 'Trễ', render: (row) => <StatusChip tone="red">{row.overdueDays} ngày</StatusChip> },
                  {
                    key: 'fine',
                    header: 'Phạt tạm tính',
                    align: 'right',
                    render: (row) => <span className="tabular font-semibold">{formatMoney(row.estimatedFineMinor)}</span>,
                  },
                ]}
                actions={(row) => <RemindButton loan={row} onReminded={overdue.reload} />}
              />
              {data.totalPages > 1 && (
                <div className="mt-4 flex justify-center">
                  <Pagination size="small" shape="rounded" count={data.totalPages} page={page + 1} onChange={(_, next) => setPage(next - 1)} />
                </div>
              )}
            </>
          )
        }
      </Section>
    </ChartCard>
  )
}

function PaymentsTable() {
  const payments = useApiData(analyticsApi.recentPayments)
  return (
    <ChartCard title="Thanh toán gần đây" description="Phạt và mua gói của mọi bạn đọc.">
      <Section data={payments} skeleton={<TableSkeleton rows={4} />}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState icon={Wallet} message="Chưa có giao dịch nào." />
          ) : (
            <DataTable
              caption="Thanh toán gần đây"
              rowKey={(row) => row.code}
              rows={rows}
              columns={[
                {
                  key: 'member',
                  header: 'Bạn đọc',
                  render: (row) => (
                    <span className="block min-w-0">
                      <span className="block truncate font-semibold">{row.userName}</span>
                      <span className="block truncate text-xs text-muted">{row.description}</span>
                    </span>
                  ),
                },
                { key: 'kind', header: 'Loại', render: (row) => <StatusChip tone={row.kind === 'FINE' ? 'amber' : 'sky'}>{row.kind === 'FINE' ? 'Phạt' : 'Gói'}</StatusChip> },
                { key: 'amount', header: 'Số tiền', align: 'right', render: (row) => <span className="tabular font-semibold">{formatMoney(row.amountMinor)}</span> },
                {
                  key: 'status',
                  header: 'Trạng thái',
                  render: (row) => (row.status === 'SUCCEEDED' ? <StatusChip tone="green">Thành công</StatusChip> : <StatusChip tone="red">Thất bại</StatusChip>),
                },
              ]}
            />
          )
        }
      </Section>
    </ChartCard>
  )
}

function TopBooks({ books }) {
  if (books.length === 0) return <EmptyState icon={BookMarked} message="Chưa có lượt mượn nào trong khoảng này." />
  return (
    <ol className="flex flex-col gap-3">
      {books.map((book, i) => (
        <li key={book.id}>
          <Link to={`/books/${book.id}`} className="group flex items-center gap-3 rounded-control p-1.5 transition-colors hover:bg-surface-2">
            <span className="tabular w-5 text-center text-sm font-bold text-muted">{i + 1}</span>
            <BookCover book={book} small className="aspect-[2/3] w-9 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold group-hover:text-accent">{book.title}</span>
              <span className="block truncate text-xs text-muted">{book.author}</span>
            </span>
            <span className="tabular text-sm font-semibold">
              {book.count} <span className="font-normal text-muted">lượt</span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  )
}

const KPIS = [
  { key: 'books', label: 'Đầu sách', icon: BookCopy, tint: 'bg-accent/10 text-accent' },
  { key: 'activeLoans', label: 'Đang cho mượn', icon: BookMarked, tint: 'bg-[#0086c9]/10 text-[#0086c9] dark:text-[#36bffa]' },
  // more overdue is bad: its trend pill turns red when it rises
  { key: 'overdue', label: 'Quá hạn', icon: AlarmClock, tint: 'bg-[#d92d20]/10 text-[#d92d20] dark:text-[#f97066]', upIsGood: false },
  { key: 'revenue', label: 'Doanh thu (phạt + gói)', icon: Wallet, tint: 'bg-[#079455]/10 text-[#079455] dark:text-[#47cd89]', format: formatMoney },
]

export default function AdminDashboardPage() {
  const user = useSelector((state) => state.auth.user)
  const [hello] = useState(greeting)
  const [preset, setPreset] = useState('30')
  const [range, setRange] = useState(() => presetRange('30'))
  // range is replaced (never mutated) when the reader picks another one, so it is a stable dependency
  const loadKpis = useCallback(() => analyticsApi.kpis(range), [range])
  const loadTrend = useCallback(() => analyticsApi.loansTrend(range), [range])
  const loadTop = useCallback(() => analyticsApi.topBooks({ ...range, limit: 5 }), [range])
  const loadPlans = useCallback(() => analyticsApi.newSubscriptions(range), [range])
  const kpis = useApiData(loadKpis)
  const trend = useApiData(loadTrend)
  const top = useApiData(loadTop)
  const plans = useApiData(loadPlans)
  const summary = useApiData(analyticsApi.summary)
  const genres = useApiData(genreApi.tree)

  const days = (new Date(range.to) - new Date(range.from)) / DAY_MS + 1
  const monthly = days > MONTHLY_AFTER_DAYS
  const sum = (points, key) => points.reduce((total, point) => total + point[key], 0)

  return (
    <div className="flex flex-col gap-5">
      <div className="mb-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted first-letter:uppercase">{TODAY}</p>
          <h1 className="mt-1 text-[26px] leading-tight font-bold tracking-[-0.02em] sm:text-[30px]">
            {hello}, <span className="text-gradient">{user?.fullName}</span> 👋
          </h1>
        </div>
        <RangePicker
          preset={preset}
          range={range}
          onPreset={(value) => {
            setPreset(value)
            setRange(presetRange(value))
          }}
          onCustom={(next) => {
            setPreset('custom')
            setRange(next)
          }}
        />
      </div>

      {/* row 1: KPIs */}
      <Section
        data={kpis}
        skeleton={
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-44" />
            ))}
          </div>
        }
      >
        {(list) => (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {KPIS.map(({ key, ...card }) => {
              const kpi = list.find((k) => k.key === key)
              return kpi && <KpiCard key={key} kpi={kpi} {...card} />
            })}
          </div>
        )}
      </Section>

      {/* row 2: loans trend 2/3 + books by genre 1/3 */}
      <div className="grid gap-5 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title={`Lượt mượn & trả theo ${monthly ? 'tháng' : 'ngày'}`}
          description={trend.data ? `${sum(trend.data, 'borrowed')} lượt mượn · ${sum(trend.data, 'returned')} lượt trả` : ' '}
        >
          <Section data={trend} skeleton={<div className="skeleton h-72" aria-hidden="true" />}>
            {(points) => <TrendChart days={monthly ? byMonth(points) : points} monthly={monthly} />}
          </Section>
        </ChartCard>
        <ChartCard title="Sách theo thể loại" description="Thể loại gốc, gồm cả thể loại con.">
          {genres.data && summary.data ? (
            <DonutChart
              slices={genres.data
                .map((node) => ({ id: node.id, label: node.name, value: node.bookCount }))
                .filter((s) => s.value > 0)
                .sort((a, b) => b.value - a.value)}
              total={summary.data.titles}
              totalLabel="đầu sách"
            />
          ) : (
            <div className="skeleton h-72" aria-hidden="true" />
          )}
        </ChartCard>
      </div>

      {/* row 3: new subscriptions per plan + top books */}
      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard title="Đăng ký mới theo gói" description="Gói được bắt đầu trong khoảng này; tài khoản mới tự vào gói miễn phí.">
          <Section data={plans} skeleton={<div className="skeleton h-56" aria-hidden="true" />}>
            {(rows) => <RankedBars rows={rows} empty="Chưa có đăng ký nào trong khoảng này." />}
          </Section>
        </ChartCard>
        <ChartCard title="Top 5 sách được mượn nhiều nhất" description="Trong khoảng thời gian đã chọn.">
          <Section data={top} skeleton={<div className="skeleton h-56" aria-hidden="true" />}>
            {(books) => <TopBooks books={books} />}
          </Section>
        </ChartCard>
      </div>

      {/* row 4: tables (not tied to the range: overdue = right now, payments = latest) */}
      <div className="grid gap-5 xl:grid-cols-2">
        <OverdueTable />
        <PaymentsTable />
      </div>
    </div>
  )
}
