import Button from '@mui/material/Button'
import Pagination from '@mui/material/Pagination'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import Tooltip from '@mui/material/Tooltip'
import { AlarmClock, BookMarked, CalendarClock, History, PartyPopper, PenLine, RefreshCw, Undo2 } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { fineApi } from '../../../api/fineApi'
import { loanApi } from '../../../api/loanApi'
import { membershipApi } from '../../../api/membershipApi'
import { useApiData } from '../../../api/useApiData'
import DataTable, { TableSkeleton } from '../../../components/DataTable'
import PageHeader from '../../../components/PageHeader'
import StatusChip from '../../../components/StatusChip'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import BookCover from '../../catalog/components/BookCover'
import { formatMoney } from '../../membership/format'
import DueChip from '../components/DueChip'
import { RenewDialog, ReturnDialog } from '../components/LoanDialogs'
import { daysLate, formatDay } from '../format'

// a reader holds at most a handful of loans (plan limit), so one page of 50 covers all active ones
const loadActive = () => loanApi.mine({ status: 'ACTIVE', size: 50, sort: 'dueDate' })
const HISTORY_SIZE = 10
const TABS = ['active', 'overdue', 'history']

const formatInstant = (instant) => new Date(instant).toLocaleDateString('vi-VN')

function BookCell({ loan }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <BookCover book={{ title: loan.bookTitle, coverUrl: loan.bookCoverUrl }} small className="aspect-[2/3] w-10 shrink-0" />
      <div className="min-w-0">
        <Link to={`/books/${loan.bookId}`} className="line-clamp-2 font-semibold transition-colors hover:text-accent">
          {loan.bookTitle}
        </Link>
        {loan.bookAuthor && <p className="truncate text-xs text-muted">{loan.bookAuthor}</p>}
      </div>
    </div>
  )
}

function SummaryCard({ icon: Icon, label, children, alert = false }) {
  return (
    <div className={`card p-5 ${alert ? '!border-[#d92d20]/30' : ''}`}>
      <p className={`flex items-center gap-2 text-sm font-medium ${alert ? 'text-[#d92d20] dark:text-[#f97066]' : 'text-muted'}`}>
        <Icon size={16} aria-hidden="true" /> {label}
      </p>
      <div className="mt-3">{children}</div>
    </div>
  )
}

// why renewing is not possible, or null when it is (same rules as LoanService.renew)
function renewBlockReason(loan, plan) {
  if (loan.overdue) return 'Sách đã quá hạn nên không gia hạn được. Hãy trả sách tại quầy.'
  if (loan.renewCount >= plan.maxRenewals) return `Bạn đã gia hạn tối đa ${plan.maxRenewals} lần theo gói ${plan.name}.`
  if (loan.renewBlockedByQueue) return 'Có bạn đọc khác đang chờ cuốn này nên không gia hạn được.'
  return null
}

function HistoryTab({ fines }) {
  const [params, setParams] = useSearchParams()
  const page = Number(params.get('page') ?? 0)
  const load = useCallback(() => loanApi.mine({ status: 'RETURNED', page, size: HISTORY_SIZE, sort: 'returnedAt,desc' }), [page])
  const history = useApiData(load)
  const fineByLoan = Object.fromEntries((fines?.fines ?? []).map((fine) => [fine.loanId, fine]))

  if (history.loading) return <TableSkeleton />
  if (history.error) return <ErrorState message={history.error.message} onRetry={history.reload} />
  if (history.data.content.length === 0) return <EmptyState icon={History} message="Bạn chưa trả cuốn sách nào." />

  const columns = [
    { key: 'book', header: 'Sách', render: (loan) => <BookCell loan={loan} /> },
    { key: 'borrowed', header: 'Ngày mượn', render: (loan) => <span className="tabular">{formatInstant(loan.borrowedAt)}</span> },
    { key: 'returned', header: 'Ngày trả', render: (loan) => <span className="tabular">{formatInstant(loan.returnedAt)}</span> },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (loan) => {
        const late = daysLate(loan.dueDate, loan.returnedAt)
        return late > 0 ? <StatusChip tone="red">Trả trễ {late} ngày</StatusChip> : <StatusChip tone="green">Trả đúng hạn</StatusChip>
      },
    },
    {
      key: 'fine',
      header: 'Tiền phạt',
      align: 'right',
      render: (loan) => {
        const fine = fineByLoan[loan.id]
        if (!fine) return <span className="text-muted">—</span>
        return (
          <span className="flex flex-col items-end gap-1">
            <span className={`tabular font-semibold ${fine.status === 'WAIVED' ? 'text-muted line-through' : ''}`}>{formatMoney(fine.amountMinor)}</span>
            <StatusChip tone={fine.status === 'WAIVED' ? 'neutral' : 'red'}>{fine.status === 'WAIVED' ? 'Đã miễn' : 'Chưa trả'}</StatusChip>
          </span>
        )
      },
    },
  ]

  return (
    <>
      <DataTable
        caption="Lịch sử mượn sách"
        columns={columns}
        rows={history.data.content}
        actions={(loan) => (
          <Button component={Link} to={`/books/${loan.bookId}?tab=reviews`} size="small" startIcon={<PenLine size={15} />}>
            Viết đánh giá
          </Button>
        )}
      />
      {history.data.totalPages > 1 && (
        <div className="mt-8 flex justify-center">
          <Pagination
            shape="rounded"
            count={history.data.totalPages}
            page={page + 1}
            onChange={(_, next) => setParams({ tab: 'history', page: String(next - 1) })}
          />
        </div>
      )}
    </>
  )
}

export default function MyLoansPage() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'active'
  const active = useApiData(loadActive)
  const subscription = useApiData(membershipApi.mySubscription)
  const fines = useApiData(fineApi.mine)
  const [renewing, setRenewing] = useState(null)
  const [returning, setReturning] = useState(null)

  const plan = subscription.data?.plan
  const loans = active.data?.content ?? []
  const overdue = loans.filter((loan) => loan.overdue)
  const next = loans[0] // sorted by due date
  const estimateByLoan = Object.fromEntries((fines.data?.estimated ?? []).map((estimate) => [estimate.loanId, estimate]))

  const columns = [
    { key: 'book', header: 'Sách', render: (loan) => <BookCell loan={loan} /> },
    { key: 'borrowed', header: 'Ngày mượn', render: (loan) => <span className="tabular">{formatInstant(loan.borrowedAt)}</span> },
    { key: 'due', header: 'Hạn trả', render: (loan) => <span className="tabular font-medium">{formatDay(loan.dueDate)}</span> },
    { key: 'left', header: 'Còn lại', render: (loan) => <DueChip loan={loan} /> },
    {
      key: 'renewals',
      header: 'Gia hạn',
      render: (loan) => (
        <span className="tabular text-muted">
          {loan.renewCount}/{plan?.maxRenewals ?? '–'}
        </span>
      ),
    },
  ]

  function actions(loan) {
    const reason = plan ? renewBlockReason(loan, plan) : 'Đang tải thông tin gói...'
    const renewButton = (
      <Button size="small" variant="outlined" startIcon={<RefreshCw size={15} />} disabled={Boolean(reason)} onClick={() => setRenewing(loan)}>
        Gia hạn
      </Button>
    )
    return (
      <span className="inline-flex gap-1.5">
        {reason ? (
          // a disabled button gets no hover events, so the tooltip sits on a wrapper
          <Tooltip title={reason}>
            <span>{renewButton}</span>
          </Tooltip>
        ) : (
          renewButton
        )}
        <Button size="small" startIcon={<Undo2 size={15} />} onClick={() => setReturning(loan)}>
          Trả sách
        </Button>
      </span>
    )
  }

  const shown = tab === 'overdue' ? overdue : loans
  const estimatedTotal = (fines.data?.estimated ?? []).reduce((sum, estimate) => sum + estimate.amountMinor, 0)

  return (
    <div>
      <PageHeader title="Sách đang mượn" description="Theo dõi hạn trả, gia hạn và xem lại những cuốn bạn đã đọc." />

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <SummaryCard icon={BookMarked} label="Đang mượn">
          {active.data ? (
            <p>
              <span className="tabular text-[30px] leading-none font-bold">{loans.length}</span>
              {plan && <span className="text-muted"> / {plan.maxActiveLoans} cuốn theo gói</span>}
            </p>
          ) : (
            <div className="skeleton h-8 w-24" />
          )}
        </SummaryCard>
        <SummaryCard icon={CalendarClock} label="Hạn trả gần nhất">
          {!active.data ? (
            <div className="skeleton h-8 w-32" />
          ) : next ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="tabular text-[22px] leading-none font-bold">{formatDay(next.dueDate)}</span>
              <DueChip loan={next} />
              <p className="w-full truncate text-xs text-muted">{next.bookTitle}</p>
            </div>
          ) : (
            <p className="text-muted">Không có sách cần trả</p>
          )}
        </SummaryCard>
        <SummaryCard icon={AlarmClock} label="Quá hạn" alert={overdue.length > 0}>
          {active.data ? (
            <p>
              <span className={`tabular text-[30px] leading-none font-bold ${overdue.length > 0 ? 'text-[#d92d20] dark:text-[#f97066]' : ''}`}>
                {overdue.length}
              </span>
              <span className="text-muted"> cuốn</span>
              {estimatedTotal > 0 && <span className="mt-1 block text-xs text-muted">Phạt tạm tính {formatMoney(estimatedTotal)}</span>}
            </p>
          ) : (
            <div className="skeleton h-8 w-16" />
          )}
        </SummaryCard>
      </div>

      <Tabs value={tab} onChange={(_, value) => setParams({ tab: value })} variant="scrollable" allowScrollButtonsMobile className="mb-6 border-b border-line">
        <Tab value="active" label={`Đang mượn${active.data ? ` (${loans.length})` : ''}`} />
        <Tab
          value="overdue"
          label={
            <span className="flex items-center gap-1.5">
              Quá hạn
              {overdue.length > 0 && (
                <span className="tabular rounded-full bg-[#d92d20] px-1.5 text-[11px] leading-[18px] font-bold text-white">{overdue.length}</span>
              )}
            </span>
          }
        />
        <Tab value="history" label="Lịch sử" />
      </Tabs>

      {tab === 'history' ? (
        <HistoryTab fines={fines.data} />
      ) : (
        <>
          {active.loading && <TableSkeleton rows={3} />}
          {active.error && <ErrorState message={active.error.message} onRetry={active.reload} />}
          {active.data &&
            !active.loading &&
            (shown.length === 0 ? (
              tab === 'overdue' ? (
                <EmptyState icon={PartyPopper} title="Không có sách quá hạn" message="Bạn đang trả sách rất đúng hẹn, tiếp tục nhé!" />
              ) : (
                <EmptyState
                  icon={BookMarked}
                  title="Bạn không có sách nào đang mượn"
                  message="Chọn sách trong kho, đặt mượn rồi nhận sách tại quầy thủ thư."
                  action={
                    <Button component={Link} to="/books" variant="contained">
                      Xem kho sách
                    </Button>
                  }
                />
              )
            ) : (
              <DataTable key={tab} caption="Sách đang mượn" columns={columns} rows={shown} actions={actions} />
            ))}
        </>
      )}

      {renewing && plan && (
        <RenewDialog
          loan={renewing}
          plan={plan}
          onClose={() => setRenewing(null)}
          onRenewed={() => {
            setRenewing(null)
            active.reload()
          }}
        />
      )}
      {returning && <ReturnDialog loan={returning} estimatedFine={estimateByLoan[returning.id]} onClose={() => setReturning(null)} />}
    </div>
  )
}
