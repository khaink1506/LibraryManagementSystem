import { AlarmClock, ArrowLeftRight, Banknote, BookOpen, Users, Wallet } from 'lucide-react'
import { Link } from 'react-router'
import { bookApi } from '../../../api/bookApi'
import { fineApi } from '../../../api/fineApi'
import { loanApi } from '../../../api/loanApi'
import { useApiData } from '../../../api/useApiData'
import { userApi } from '../../../api/userApi'
import PageHeader from '../../../components/PageHeader'
import StatusChip from '../../../components/StatusChip'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { formatDate, formatMoney } from '../../../lib/format'
import { formatDay, loanStatus } from '../../desk/loanFormat'
import StatTile from '../components/StatTile'

// shortcut: 7 requests, counts read from totalElements; make one GET /api/admin/dashboard if the page gets slow
const loadTitles = () => bookApi.adminSearch({ status: 'ACTIVE', size: 1 })
const loadMembers = () => userApi.adminSearch({ role: 'MEMBER', size: 1 })
const loadActive = () => loanApi.deskLoans({ tab: 'ACTIVE', size: 1 })
const loadOverdue = () => loanApi.deskLoans({ tab: 'OVERDUE', size: 1 })
const loadRecent = () => loanApi.deskLoans({ size: 5 })

const RED = 'bg-[#d92d20]/10 text-[#d92d20] dark:text-[#f97066]'
const GREEN = 'bg-[#079455]/10 text-[#079455] dark:text-[#47cd89]'
const ACCENT = 'bg-accent/10 text-accent'

// a tile's value: skeleton while loading, a dash when its request failed
function shown({ data, loading }, read) {
  if (loading) return <span className="skeleton block h-7 w-20" />
  return data ? read(data) : '—'
}
const count = (n) => n.toLocaleString('vi-VN')
const total = (page) => count(page.totalElements)

// overdue comes from the server (library time zone), not from the browser's date
function chipOf(loan) {
  if (loan.status === 'RETURNED') return loanStatus(loan)
  return loan.overdue ? { tone: 'red', label: 'Quá hạn' } : { tone: 'sky', label: 'Đang mượn' }
}

function ListCard({ title, source, rows, empty, footer, children }) {
  return (
    <section className="card min-w-0 p-5">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {source.loading ? (
        <div className="skeleton h-64" aria-hidden="true" />
      ) : source.error ? (
        <ErrorState message={source.error.message} onRetry={source.reload} />
      ) : rows.length === 0 ? (
        <EmptyState message={empty} />
      ) : (
        <ul className="divide-y divide-line">{rows.map(children)}</ul>
      )}
      {footer}
    </section>
  )
}

export default function AdminDashboardPage() {
  const titles = useApiData(loadTitles)
  const members = useApiData(loadMembers)
  const active = useApiData(loadActive)
  const overdue = useApiData(loadOverdue)
  const fines = useApiData(fineApi.summary)
  const recent = useApiData(loadRecent)
  const popular = useApiData(bookApi.popular)

  return (
    <>
      <PageHeader title="Tổng quan" description="Tình hình thư viện hiện tại." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatTile to="/admin/books?status=ACTIVE" icon={BookOpen} tint={ACCENT} label="Đầu sách đang hiện" value={shown(titles, total)} />
        <StatTile to="/admin/users?role=MEMBER" icon={Users} tint={ACCENT} label="Bạn đọc" value={shown(members, total)} />
        <StatTile to="/desk/loans?tab=ACTIVE" icon={ArrowLeftRight} tint={ACCENT} label="Đang mượn" value={shown(active, total)} />
        <StatTile to="/desk/loans?tab=OVERDUE" icon={AlarmClock} tint={overdue.data?.totalElements > 0 ? RED : ACCENT} label="Quá hạn" value={shown(overdue, total)} />
        <StatTile
          to="/admin/fines"
          icon={Wallet}
          tint={RED}
          label="Nợ phạt chưa thu"
          value={shown(fines, (s) => formatMoney(s.outstandingMinor))}
          hint={fines.data && `${count(fines.data.outstandingCount)} khoản chưa trả đủ`}
        />
        <StatTile to="/admin/fines?status=PAID" icon={Banknote} tint={GREEN} label="Đã thu tháng này" value={shown(fines, (s) => formatMoney(s.collectedThisMonthMinor))} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ListCard
          title="Lượt mượn gần đây"
          source={recent}
          rows={recent.data?.content}
          empty="Chưa có lượt mượn nào."
          footer={
            <Link to="/desk/loans" className="mt-3 inline-block text-sm font-semibold text-accent hover:underline">
              Xem tất cả
            </Link>
          }
        >
          {({ loan, memberName }) => {
            const chip = chipOf(loan)
            return (
              <li key={loan.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{loan.bookTitle}</p>
                  <p className="truncate text-sm text-muted">{memberName}</p>
                  <p className="tabular text-xs text-muted">
                    Mượn {formatDate(loan.borrowedAt)} · Hạn {formatDay(loan.dueDate)}
                  </p>
                </div>
                <StatusChip tone={chip.tone}>{chip.label}</StatusChip>
              </li>
            )
          }}
        </ListCard>
        <ListCard title="Sách mượn nhiều (30 ngày qua)" source={popular} rows={popular.data?.slice(0, 5)} empty="30 ngày qua chưa có ai mượn sách.">
          {(book) => (
            <li key={book.id} className="py-3">
              <p className="truncate font-semibold">{book.title}</p>
              <p className="truncate text-sm text-muted">{book.author}</p>
            </li>
          )}
        </ListCard>
      </div>
    </>
  )
}
