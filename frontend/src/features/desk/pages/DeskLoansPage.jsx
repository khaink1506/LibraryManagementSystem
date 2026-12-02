import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import TablePagination from '@mui/material/TablePagination'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import { ArrowLeftRight, CalendarPlus, Eye, Plus, Undo2, X } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router'
import { loanApi } from '../../../api/loanApi'
import { useApiData } from '../../../api/useApiData'
import Avatar from '../../../components/Avatar'
import DataTable, { TableSkeleton } from '../../../components/DataTable'
import PageHeader from '../../../components/PageHeader'
import SearchField from '../../../components/SearchField'
import Segmented from '../../../components/Segmented'
import StatusChip from '../../../components/StatusChip'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { toast } from '../../../lib/toast'
import BookCover from '../../catalog/components/BookCover'
import { formatDate, formatMoney } from '../../membership/format'
import { LoanDetailDialog, RenewLoanDialog, ReturnLoanDialog } from '../components/LoanActionDialogs'
import NewLoanDialog from '../components/NewLoanDialog'
import { formatDay, loanStatus } from '../loanFormat'

const TABS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'ACTIVE', label: 'Đang mượn' },
  { value: 'OVERDUE', label: 'Quá hạn' },
  { value: 'RETURNED', label: 'Đã trả' },
]
const PAGE_SIZES = [10, 20, 50]

// URL params -> API params (the URL holds the filters, so Back and shared links work)
function apiParams(params) {
  return {
    tab: params.get('tab') || 'ALL',
    q: params.get('q') || undefined,
    from: params.get('from') || undefined,
    to: params.get('to') || undefined,
    page: params.get('page') ?? 0,
    size: params.get('size') ?? PAGE_SIZES[0],
    // overdue first by how late they are; otherwise newest loans first
    sort: params.get('tab') === 'OVERDUE' ? 'dueDate,asc' : 'borrowedAt,desc',
  }
}

export default function DeskLoansPage() {
  const [params, setParams] = useSearchParams()
  const query = params.toString()
  const [searchText, setSearchText] = useState(params.get('q') ?? '')
  const load = useCallback(() => loanApi.deskLoans(apiParams(new URLSearchParams(query))), [query])
  const loans = useApiData(load)
  // { kind: 'new' | 'return' | 'renew' | 'view', row }
  const [dialog, setDialog] = useState(null)

  function updateFilters(changes) {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  const done = (message) => {
    setDialog(null)
    toast.success(message)
    loans.reload()
  }

  const hasFilters = ['q', 'from', 'to'].some((key) => params.get(key))
  const rows = loans.data?.content ?? []

  const columns = [
    {
      key: 'book',
      header: 'Lượt mượn',
      render: ({ loan }) => (
        <div className="flex min-w-0 items-center gap-3">
          <BookCover book={{ title: loan.bookTitle, coverUrl: loan.bookCoverUrl }} small className="aspect-[2/3] w-8 shrink-0" />
          <div className="min-w-0">
            <p className="max-w-56 truncate font-semibold">{loan.bookTitle}</p>
            <p className="truncate text-xs text-muted">
              <span className="tabular">#{loan.id}</span> · {loan.bookAuthor}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'member',
      header: 'Bạn đọc',
      render: (row) => (
        <div className="flex min-w-0 items-center gap-2">
          <Avatar name={row.memberName} src={row.memberAvatarUrl} size={28} />
          <div className="min-w-0">
            <p className="max-w-44 truncate font-medium">{row.memberName}</p>
            <p className="max-w-44 truncate text-xs text-muted">{row.memberEmail}</p>
          </div>
        </div>
      ),
    },
    { key: 'borrowed', header: 'Ngày mượn', render: ({ loan }) => <span className="tabular whitespace-nowrap">{formatDate(loan.borrowedAt)}</span> },
    { key: 'due', header: 'Hạn trả', render: ({ loan }) => <span className="tabular whitespace-nowrap">{formatDay(loan.dueDate)}</span> },
    { key: 'renewals', header: 'Gia hạn', align: 'right', render: ({ loan }) => <span className="tabular">{loan.renewCount}</span> },
    {
      key: 'status',
      header: 'Trạng thái',
      render: ({ loan }) => {
        const status = loanStatus(loan)
        return <StatusChip tone={status.tone}>{status.label}</StatusChip>
      },
    },
    {
      key: 'fine',
      header: 'Tiền phạt',
      align: 'right',
      render: (row) =>
        row.fineMinor > 0 ? (
          <span className="tabular whitespace-nowrap" title={row.fineEstimated ? 'Tạm tính nếu trả hôm nay' : undefined}>
            <span className="font-semibold">{formatMoney(row.fineMinor)}</span>
            {row.fineEstimated && <span className="block text-[11px] text-muted">tạm tính</span>}
          </span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
  ]

  function actions(row) {
    const { loan } = row
    const active = loan.status === 'ACTIVE'
    const renewBlocked = loan.overdue ? 'Đã quá hạn, không thể gia hạn' : loan.renewBlockedByQueue ? 'Có người đang chờ cuốn này' : null
    return (
      <span className="inline-flex items-center gap-1">
        {active && (
          <Button size="small" variant="outlined" startIcon={<Undo2 size={15} />} onClick={() => setDialog({ kind: 'return', row })}>
            Nhận trả
          </Button>
        )}
        {active && (
          <Tooltip title={renewBlocked ?? 'Gia hạn'}>
            {/* span: a disabled button fires no events, so the tooltip needs a wrapper */}
            <span>
              <IconButton size="small" disabled={Boolean(renewBlocked)} onClick={() => setDialog({ kind: 'renew', row })} aria-label={`Gia hạn "${loan.bookTitle}"`}>
                <CalendarPlus size={17} />
              </IconButton>
            </span>
          </Tooltip>
        )}
        <Tooltip title="Xem chi tiết">
          <IconButton size="small" onClick={() => setDialog({ kind: 'view', row })} aria-label={`Xem lượt mượn #${loan.id}`}>
            <Eye size={17} />
          </IconButton>
        </Tooltip>
      </span>
    )
  }

  return (
    <div>
      <PageHeader
        title="Mượn / Trả"
        description="Tất cả lượt mượn: cho mượn, nhận trả, gia hạn."
        actions={
          <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setDialog({ kind: 'new' })}>
            Cho mượn
          </Button>
        }
      />

      <div className="mb-4 overflow-x-auto">
        <Segmented id="loan-tabs" label="Lọc theo trạng thái" value={params.get('tab') ?? 'ALL'} onChange={(tab) => updateFilters({ tab: tab === 'ALL' ? '' : tab })} options={TABS} />
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-80">
          <SearchField value={searchText} onChange={setSearchText} onSubmit={() => updateFilters({ q: searchText.trim() })} placeholder="Bạn đọc hoặc tên sách" />
        </div>
        <TextField
          type="date"
          size="small"
          label="Mượn từ ngày"
          value={params.get('from') ?? ''}
          onChange={(e) => updateFilters({ from: e.target.value })}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: params.get('to') ?? undefined } }}
        />
        <TextField
          type="date"
          size="small"
          label="Đến ngày"
          value={params.get('to') ?? ''}
          onChange={(e) => updateFilters({ to: e.target.value })}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: params.get('from') ?? undefined } }}
        />
        {hasFilters && (
          <Button
            startIcon={<X size={16} />}
            onClick={() => {
              setSearchText('')
              updateFilters({ q: '', from: '', to: '' })
            }}
          >
            Xóa lọc
          </Button>
        )}
      </div>

      {loans.loading && !loans.data && <TableSkeleton />}
      {loans.error && <ErrorState message={loans.error.message} onRetry={loans.reload} />}
      {loans.data &&
        (rows.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title="Không có lượt mượn nào"
            message={hasFilters ? 'Thử bỏ bớt bộ lọc.' : 'Bấm "Cho mượn" để tạo lượt mượn đầu tiên.'}
          />
        ) : (
          <>
            <DataTable caption="Danh sách lượt mượn" columns={columns} rows={rows} rowKey={(row) => row.loan.id} actions={actions} />
            <TablePagination
              component="div"
              count={loans.data.totalElements}
              page={loans.data.page}
              rowsPerPage={loans.data.size}
              rowsPerPageOptions={PAGE_SIZES}
              onPageChange={(_, page) => updateFilters({ page: String(page) })}
              onRowsPerPageChange={(e) => updateFilters({ size: e.target.value })}
              labelRowsPerPage="Số dòng"
              labelDisplayedRows={({ from, to, count }) => `${from}–${to} / ${count}`}
            />
          </>
        ))}

      {dialog?.kind === 'new' && (
        <NewLoanDialog onClose={() => setDialog(null)} onCreated={(loan) => done(`Đã cho mượn "${loan.bookTitle}", hạn trả ${formatDay(loan.dueDate)}.`)} />
      )}
      {dialog?.kind === 'return' && (
        <ReturnLoanDialog
          row={dialog.row}
          onClose={() => setDialog(null)}
          onDone={(loan) => done(loan.returnCondition === 'LOST' ? `Đã ghi nhận mất "${loan.bookTitle}" và trừ khỏi kho.` : `Đã nhận trả "${loan.bookTitle}".`)}
        />
      )}
      {dialog?.kind === 'renew' && (
        <RenewLoanDialog row={dialog.row} onClose={() => setDialog(null)} onDone={(loan) => done(`Đã gia hạn đến ${formatDay(loan.dueDate)}.`)} />
      )}
      {dialog?.kind === 'view' && <LoanDetailDialog row={dialog.row} onClose={() => setDialog(null)} />}
    </div>
  )
}
