import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import TablePagination from '@mui/material/TablePagination'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import { Download, Eye, Globe, Receipt, Store, X } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router'
import { toApiError } from '../../../api/errors'
import { paymentApi } from '../../../api/paymentApi'
import { useApiData } from '../../../api/useApiData'
import Avatar from '../../../components/Avatar'
import DataTable, { TableSkeleton } from '../../../components/DataTable'
import PageHeader from '../../../components/PageHeader'
import SearchField from '../../../components/SearchField'
import Segmented from '../../../components/Segmented'
import StatusChip from '../../../components/StatusChip'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { toast } from '../../../lib/toast'
import { formatDateTime } from '../../fines/payment'
import { formatMoney } from '../../membership/format'
import { METHOD_LABELS } from '../../payments/methods'
import PaymentDetailDrawer from '../components/PaymentDetailDrawer'
import { PAYMENT_STATUS, PAYMENT_TYPES } from '../paymentLabels'

const PAGE_SIZES = [20, 50, 100]
const FILTER_KEYS = ['type', 'status', 'source', 'from', 'to', 'q']

// URL params -> API filters (the URL holds the filters, so Back and shared links work)
function filtersOf(params) {
  return Object.fromEntries(FILTER_KEYS.map((key) => [key, params.get(key) || undefined]))
}

export default function AdminPaymentsPage() {
  const [params, setParams] = useSearchParams()
  const query = params.toString()
  const [searchText, setSearchText] = useState(params.get('q') ?? '')
  const load = useCallback(() => {
    const p = new URLSearchParams(query)
    return paymentApi.list({ ...filtersOf(p), page: p.get('page') ?? 0, size: p.get('size') ?? PAGE_SIZES[0] })
  }, [query])
  const payments = useApiData(load)
  const [openCode, setOpenCode] = useState(null)
  const [exporting, setExporting] = useState(false)

  function updateFilters(changes) {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  async function exportCsv() {
    setExporting(true)
    try {
      await paymentApi.exportCsv(filtersOf(params))
    } catch (apiError) {
      toast.error(toApiError(apiError).message)
    } finally {
      setExporting(false)
    }
  }

  const hasFilters = FILTER_KEYS.some((key) => params.get(key))
  const rows = payments.data?.content ?? []

  const columns = [
    {
      key: 'code',
      header: 'Mã giao dịch',
      render: (p) => (
        <button type="button" onClick={() => setOpenCode(p.code)} className="text-left">
          <span className="block font-mono text-[13px] font-semibold whitespace-nowrap hover:text-accent">{p.code}</span>
          <span className="block max-w-48 truncate text-xs text-muted">{p.description}</span>
        </button>
      ),
    },
    {
      key: 'member',
      header: 'Bạn đọc',
      render: (p) => (
        <div className="flex min-w-0 items-center gap-2">
          <Avatar name={p.memberName} src={p.memberAvatarUrl} size={28} />
          <div className="min-w-0">
            <p className="max-w-44 truncate font-medium">{p.memberName}</p>
            <p className="max-w-44 truncate text-xs text-muted">{p.memberEmail}</p>
          </div>
        </div>
      ),
    },
    { key: 'type', header: 'Loại', render: (p) => <StatusChip tone={p.kind === 'FINE' ? 'amber' : 'sky'}>{PAYMENT_TYPES[p.kind]}</StatusChip> },
    {
      key: 'amount',
      header: 'Số tiền',
      align: 'right',
      render: (p) => <span className={`tabular font-semibold whitespace-nowrap ${p.status === 'FAILED' ? 'text-muted line-through' : ''}`}>{formatMoney(p.amountMinor)}</span>,
    },
    {
      key: 'method',
      header: 'Phương thức',
      render: (p) => (
        <span className="whitespace-nowrap">
          {METHOD_LABELS[p.method]}
          {p.cardLast4 && <span className="text-muted"> •••• {p.cardLast4}</span>}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (p) => <StatusChip tone={PAYMENT_STATUS[p.status].tone}>{PAYMENT_STATUS[p.status].label}</StatusChip>,
    },
    {
      key: 'source',
      header: 'Nguồn',
      render: (p) => (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm">
          {p.desk ? <Store size={15} className="text-accent" aria-hidden="true" /> : <Globe size={15} className="text-muted" aria-hidden="true" />}
          {p.desk ? 'Tại quầy' : 'Online'}
        </span>
      ),
    },
    { key: 'date', header: 'Thời điểm', render: (p) => <span className="tabular whitespace-nowrap">{formatDateTime(p.createdAt)}</span> },
  ]

  return (
    <div>
      <PageHeader
        title="Thanh toán"
        description="Mọi giao dịch phạt và gói: bạn đọc trả online qua cổng giả lập, hoặc thu tại quầy."
        actions={
          <Button variant="outlined" startIcon={exporting ? <CircularProgress size={16} /> : <Download size={17} />} disabled={exporting} onClick={exportCsv}>
            Xuất CSV
          </Button>
        }
      />

      <div className="mb-4 overflow-x-auto">
        <Segmented
          id="payment-type"
          label="Loại giao dịch"
          value={params.get('type') ?? ''}
          onChange={(type) => updateFilters({ type })}
          options={[
            { value: '', label: 'Tất cả' },
            { value: 'FINE', label: 'Phạt' },
            { value: 'PLAN', label: 'Gói' },
          ]}
        />
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-72">
          <SearchField value={searchText} onChange={setSearchText} onSubmit={() => updateFilters({ q: searchText.trim() })} placeholder="Mã giao dịch, tên hoặc email" />
        </div>
        <TextField select size="small" label="Trạng thái" className="min-w-36" value={params.get('status') ?? ''} onChange={(e) => updateFilters({ status: e.target.value })}>
          <MenuItem value="">Tất cả</MenuItem>
          <MenuItem value="SUCCEEDED">Thành công</MenuItem>
          <MenuItem value="FAILED">Thất bại</MenuItem>
        </TextField>
        <TextField select size="small" label="Nguồn" className="min-w-36" value={params.get('source') ?? ''} onChange={(e) => updateFilters({ source: e.target.value })}>
          <MenuItem value="">Tất cả</MenuItem>
          <MenuItem value="ONLINE">Online</MenuItem>
          <MenuItem value="DESK">Tại quầy</MenuItem>
        </TextField>
        <TextField
          type="date"
          size="small"
          label="Từ ngày"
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
              setParams({})
            }}
          >
            Xóa lọc
          </Button>
        )}
      </div>

      {payments.loading && !payments.data && <TableSkeleton />}
      {payments.error && <ErrorState message={payments.error.message} onRetry={payments.reload} />}
      {payments.data &&
        (rows.length === 0 ? (
          <EmptyState icon={Receipt} title="Không có giao dịch nào" message={hasFilters ? 'Thử bỏ bớt bộ lọc.' : 'Chưa có thanh toán nào.'} />
        ) : (
          <>
            <DataTable
              caption="Danh sách giao dịch"
              columns={columns}
              rows={rows}
              rowKey={(p) => p.code}
              actions={(p) => (
                <Tooltip title="Xem chi tiết">
                  <IconButton size="small" onClick={() => setOpenCode(p.code)} aria-label={`Xem giao dịch ${p.code}`}>
                    <Eye size={17} />
                  </IconButton>
                </Tooltip>
              )}
            />
            <TablePagination
              component="div"
              count={payments.data.totalElements}
              page={payments.data.page}
              rowsPerPage={payments.data.size}
              rowsPerPageOptions={PAGE_SIZES}
              onPageChange={(_, page) => updateFilters({ page: String(page) })}
              onRowsPerPageChange={(e) => updateFilters({ size: e.target.value })}
              labelRowsPerPage="Số dòng"
              labelDisplayedRows={({ from, to, count }) => `${from}–${to} / ${count}`}
            />
          </>
        ))}

      {openCode && <PaymentDetailDrawer code={openCode} onClose={() => setOpenCode(null)} />}
    </div>
  )
}
