import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Pagination from '@mui/material/Pagination'
import Tooltip from '@mui/material/Tooltip'
import { Banknote, Eye, HandCoins, HeartHandshake, ShieldCheck, Wallet } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router'
import { fineApi } from '../../../api/fineApi'
import { useApiData } from '../../../api/useApiData'
import DataTable, { TableSkeleton } from '../../../components/DataTable'
import PageHeader from '../../../components/PageHeader'
import Segmented from '../../../components/Segmented'
import StatusChip from '../../../components/StatusChip'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { toast } from '../../../lib/toast'
import { fineStatus, remainingOf } from '../../fines/payment'
import { formatDate, formatMoney } from '../../membership/format'
import { FineDetailDialog, RecordPaymentDialog, WaiveDialog } from '../components/FineDialogs'
import FineRulesCard from '../components/FineRulesCard'

const TABS = [
  { value: 'UNPAID', label: 'Chưa xử lý' },
  { value: 'PAID', label: 'Đã trả' },
  { value: 'WAIVED', label: 'Đã miễn' },
  { value: 'ALL', label: 'Tất cả' },
]
const EMPTY = {
  UNPAID: 'Không có khoản phạt nào cần xử lý.',
  PAID: 'Chưa có khoản phạt nào được trả đủ.',
  WAIVED: 'Chưa miễn khoản phạt nào.',
  ALL: 'Chưa có khoản phạt nào.',
}

function StatTile({ icon: Icon, tint, label, value, hint }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${tint}`}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-muted">{label}</p>
        <p className="tabular text-2xl leading-tight font-extrabold tracking-[-0.02em]">{value}</p>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
    </div>
  )
}

function Summary({ summary }) {
  if (summary.error) return null // the table below shows the real error
  const s = summary.data
  if (!s) {
    return (
      <div className="mb-6 grid gap-4 sm:grid-cols-3" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-24" />
        ))}
      </div>
    )
  }
  return (
    <div className="mb-6 grid gap-4 sm:grid-cols-3">
      <StatTile icon={Wallet} tint="bg-[#d92d20]/10 text-[#d92d20] dark:text-[#f97066]" label="Đang nợ" value={formatMoney(s.outstandingMinor)} hint={`${s.outstandingCount} khoản chưa trả đủ`} />
      <StatTile icon={Banknote} tint="bg-[#079455]/10 text-[#079455] dark:text-[#47cd89]" label="Đã thu tháng này" value={formatMoney(s.collectedThisMonthMinor)} hint="Online và tại quầy" />
      <StatTile icon={HeartHandshake} tint="bg-accent/10 text-accent" label="Đã miễn" value={formatMoney(s.waivedMinor)} hint={`${s.waivedCount} khoản`} />
    </div>
  )
}

export default function AdminFinesPage() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? 'UNPAID'
  const page = params.get('page') ?? '0'
  const load = useCallback(() => fineApi.list({ status: status === 'ALL' ? undefined : status, page }), [status, page])
  const fines = useApiData(load)
  const summary = useApiData(fineApi.summary)
  // { kind: 'pay' | 'waive' | 'view', fine }
  const [dialog, setDialog] = useState(null)

  function done(message) {
    setDialog(null)
    toast.success(message)
    fines.reload()
    summary.reload()
  }

  const columns = [
    {
      key: 'user',
      header: 'Bạn đọc',
      render: (fine) => (
        <div className="min-w-0">
          <p className="max-w-48 truncate font-semibold">{fine.userName}</p>
          <p className="max-w-48 truncate text-xs text-muted">{fine.userEmail}</p>
        </div>
      ),
    },
    { key: 'book', header: 'Sách', render: (fine) => <span className="line-clamp-2 max-w-56">{fine.bookTitle}</span> },
    { key: 'reason', header: 'Lý do', render: (fine) => <span className="whitespace-nowrap">Trễ {fine.overdueDays} ngày</span> },
    { key: 'amount', header: 'Số tiền', align: 'right', render: (fine) => <span className="tabular">{formatMoney(fine.amountMinor)}</span> },
    {
      key: 'paid',
      header: 'Đã trả',
      align: 'right',
      render: (fine) => <span className={`tabular ${fine.paidMinor > 0 ? '' : 'text-muted'}`}>{formatMoney(fine.paidMinor)}</span>,
    },
    {
      key: 'remaining',
      header: 'Còn lại',
      align: 'right',
      render: (fine) => <span className="tabular font-semibold">{formatMoney(remainingOf(fine))}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (fine) => {
        const s = fineStatus(fine)
        return <StatusChip tone={s.tone}>{s.label}</StatusChip>
      },
    },
    { key: 'created', header: 'Ngày ghi nhận', render: (fine) => <span className="tabular whitespace-nowrap">{formatDate(fine.createdAt)}</span> },
  ]

  function actions(fine) {
    const open = fine.status === 'UNPAID'
    return (
      <span className="inline-flex items-center gap-1">
        {open && (
          <Button size="small" variant="outlined" startIcon={<Banknote size={15} />} onClick={() => setDialog({ kind: 'pay', fine })}>
            Ghi nhận
          </Button>
        )}
        {open && (
          <Tooltip title="Miễn phạt">
            <IconButton size="small" onClick={() => setDialog({ kind: 'waive', fine })} aria-label={`Miễn phạt cho ${fine.userName}`}>
              <HandCoins size={17} />
            </IconButton>
          </Tooltip>
        )}
        <Tooltip title="Xem chi tiết">
          <IconButton size="small" onClick={() => setDialog({ kind: 'view', fine })} aria-label={`Xem khoản phạt của ${fine.userName}`}>
            <Eye size={17} />
          </IconButton>
        </Tooltip>
      </span>
    )
  }

  return (
    <div>
      <PageHeader title="Quản lý phạt" description="Các khoản phạt trả sách trễ: bạn đọc trả online, thu tại quầy, hoặc miễn phạt khi có lý do chính đáng." />

      <Summary summary={summary} />

      <div className="mb-4 overflow-x-auto">
        <Segmented id="fine-status" label="Loại khoản phạt" value={status} onChange={(value) => setParams({ status: value })} options={TABS} />
      </div>

      {fines.loading && !fines.data && <TableSkeleton />}
      {fines.error && <ErrorState message={fines.error.message} onRetry={fines.reload} />}
      {fines.data &&
        (fines.data.content.length === 0 ? (
          <EmptyState icon={ShieldCheck} message={EMPTY[status]} />
        ) : (
          <DataTable caption="Danh sách khoản phạt" columns={columns} rows={fines.data.content} actions={actions} />
        ))}
      {fines.data?.totalPages > 1 && (
        <div className="mt-6 flex justify-center">
          <Pagination shape="rounded" count={fines.data.totalPages} page={fines.data.page + 1} onChange={(_, next) => setParams({ status, page: String(next - 1) })} />
        </div>
      )}

      <div className="mt-8">
        <FineRulesCard />
      </div>

      {dialog?.kind === 'pay' && <RecordPaymentDialog fine={dialog.fine} onClose={() => setDialog(null)} onDone={done} />}
      {dialog?.kind === 'waive' && <WaiveDialog fine={dialog.fine} onClose={() => setDialog(null)} onDone={done} />}
      {dialog?.kind === 'view' && <FineDetailDialog fineId={dialog.fine.id} onClose={() => setDialog(null)} />}
    </div>
  )
}
