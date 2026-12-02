import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Pagination from '@mui/material/Pagination'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import { AlertTriangle, CalendarCheck, CreditCard, FileText, ListChecks, ShieldCheck, Wallet } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { fineApi } from '../../../api/fineApi'
import { useApiData } from '../../../api/useApiData'
import DataTable, { TableSkeleton } from '../../../components/DataTable'
import PageHeader from '../../../components/PageHeader'
import StatusChip from '../../../components/StatusChip'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { formatDay } from '../../loans/format'
import { formatDate, formatMoney } from '../../membership/format'
import PayDialog from '../components/PayDialog'
import { METHOD_LABELS, fineStatus, formatDateTime, remainingOf } from '../payment'

const TABS = ['fines', 'payments']

function Summary({ data, onPayAll }) {
  const owing = data.unpaidTotalMinor > 0
  return (
    <section className="card overflow-hidden">
      <div className="grid md:grid-cols-[1.4fr_1fr]">
        <div className={`p-6 sm:p-7 ${owing ? 'bg-[#d92d20]/[0.06]' : ''}`}>
          <p className="flex items-center gap-2 text-sm font-medium text-muted">
            <Wallet size={16} aria-hidden="true" /> Tổng còn nợ
          </p>
          <p
            className={`tabular mt-2 text-[40px] leading-tight font-extrabold tracking-[-0.03em] sm:text-[46px] ${
              owing ? 'text-[#d92d20] dark:text-[#f97066]' : ''
            }`}
          >
            {formatMoney(data.unpaidTotalMinor)}
          </p>
          {owing ? (
            <Button variant="contained" size="large" className="!mt-5" startIcon={<CreditCard size={18} />} onClick={onPayAll}>
              Trả tất cả
            </Button>
          ) : (
            <p className="mt-3 flex items-center gap-2 text-sm text-[#079455] dark:text-[#47cd89]">
              <ShieldCheck size={16} aria-hidden="true" /> Bạn không nợ khoản phạt nào.
            </p>
          )}
        </div>
        <dl className="grid grid-cols-2 divide-x divide-line border-t border-line md:grid-cols-1 md:divide-x-0 md:divide-y md:border-t-0 md:border-l">
          <div className="p-5 sm:p-6">
            <dt className="flex items-center gap-2 text-sm text-muted">
              <CalendarCheck size={15} aria-hidden="true" /> Đã trả tháng này
            </dt>
            <dd className="tabular mt-1.5 text-[22px] font-bold">{formatMoney(data.paidThisMonthMinor)}</dd>
          </div>
          <div className="p-5 sm:p-6">
            <dt className="flex items-center gap-2 text-sm text-muted">
              <ListChecks size={15} aria-hidden="true" /> Khoản chưa trả
            </dt>
            <dd className="tabular mt-1.5 text-[22px] font-bold">{data.unpaidCount}</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}

function FinesTab({ data, onPay }) {
  const columns = [
    {
      key: 'book',
      header: 'Sách',
      render: (fine) => (
        <Link to={`/books/${fine.bookId}`} className="line-clamp-2 font-semibold transition-colors hover:text-accent">
          {fine.bookTitle}
        </Link>
      ),
    },
    {
      key: 'reason',
      header: 'Lý do',
      render: (fine) => (
        <span title={`${fine.overdueDays} ngày × ${formatMoney(fine.ratePerDayMinor)}/ngày`}>Trả trễ {fine.overdueDays} ngày</span>
      ),
    },
    { key: 'date', header: 'Ngày phạt', render: (fine) => <span className="tabular">{formatDate(fine.createdAt)}</span> },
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
        const status = fineStatus(fine)
        return (
          <span title={fine.status === 'WAIVED' ? `Miễn ngày ${formatDate(fine.waivedAt)}: ${fine.waiveReason}` : undefined}>
            <StatusChip tone={status.tone}>{status.label}</StatusChip>
          </span>
        )
      },
    },
  ]

  return (
    <div className="flex flex-col gap-8">
      {data.estimated.length > 0 && (
        <Alert severity="warning" icon={<AlertTriangle size={20} />}>
          <p className="font-semibold">Sách đang quá hạn, chưa trả</p>
          <ul className="mt-1 space-y-0.5">
            {data.estimated.map((item) => (
              <li key={item.loanId}>
                “{item.bookTitle}”: hạn {formatDay(item.dueDate)}, trễ {item.overdueDays} ngày, phạt tạm tính{' '}
                <strong className="tabular">{formatMoney(item.amountMinor)}</strong>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs">Khoản phạt chỉ được ghi nhận và thanh toán sau khi bạn trả sách tại quầy.</p>
        </Alert>
      )}

      {data.fines.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="Không có khoản phạt nào" message="Hãy tiếp tục trả sách đúng hạn nhé!" />
      ) : (
        <DataTable
          caption="Các khoản phạt"
          columns={columns}
          rows={data.fines}
          actions={(fine) =>
            remainingOf(fine) > 0 && (
              <Button size="small" variant="outlined" onClick={() => onPay([fine])}>
                Trả
              </Button>
            )
          }
        />
      )}
    </div>
  )
}

function PaymentsTab() {
  const [params, setParams] = useSearchParams()
  const page = Number(params.get('page') ?? 0)
  const load = useCallback(() => fineApi.payments({ page, size: 10 }), [page])
  const payments = useApiData(load)

  if (payments.loading) return <TableSkeleton />
  if (payments.error) return <ErrorState message={payments.error.message} onRetry={payments.reload} />
  if (payments.data.content.length === 0) return <EmptyState icon={CreditCard} message="Bạn chưa có giao dịch thanh toán nào." />

  const columns = [
    { key: 'date', header: 'Thời gian', render: (p) => <span className="tabular">{formatDateTime(p.createdAt)}</span> },
    { key: 'code', header: 'Mã giao dịch', render: (p) => <span className="tabular font-mono text-xs">{p.code}</span> },
    {
      key: 'method',
      header: 'Phương thức',
      render: (p) => `${METHOD_LABELS[p.method]}${p.cardLast4 ? ` •••• ${p.cardLast4}` : ''}`,
    },
    { key: 'amount', header: 'Số tiền', align: 'right', render: (p) => <span className="tabular font-semibold">{formatMoney(p.amountMinor)}</span> },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (p) => (p.status === 'SUCCEEDED' ? <StatusChip tone="green">Thành công</StatusChip> : <StatusChip tone="red">Thất bại</StatusChip>),
    },
  ]

  return (
    <>
      <DataTable
        caption="Lịch sử thanh toán"
        columns={columns}
        rows={payments.data.content}
        rowKey={(p) => p.code}
        actions={(p) =>
          p.status === 'SUCCEEDED' && (
            <Button component={Link} to={`/me/fines/receipts/${p.code}`} target="_blank" size="small" startIcon={<FileText size={15} />}>
              Biên lai
            </Button>
          )
        }
      />
      {payments.data.totalPages > 1 && (
        <div className="mt-8 flex justify-center">
          <Pagination
            shape="rounded"
            count={payments.data.totalPages}
            page={page + 1}
            onChange={(_, next) => setParams({ tab: 'payments', page: String(next - 1) })}
          />
        </div>
      )}
    </>
  )
}

export default function MyFinesPage() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'fines'
  const { data, error, loading, reload } = useApiData(fineApi.mine)
  // the fines in the pay dialog, or null when it is closed
  const [paying, setPaying] = useState(null)
  // bumped after each payment so the history tab reloads
  const [paymentsVersion, setPaymentsVersion] = useState(0)

  return (
    <div>
      <PageHeader title="Phạt của tôi" description="Khoản phạt trả sách trễ, thanh toán online và lịch sử giao dịch." />
      {loading && !data && (
        <div className="flex flex-col gap-4" aria-hidden="true">
          <div className="skeleton h-48" />
          <div className="skeleton h-64" />
        </div>
      )}
      {error && !data && <ErrorState message={error.message} onRetry={reload} />}
      {data && (
        <div className="flex flex-col gap-6">
          {data.blocked && (
            <Alert severity="error">
              Bạn đang nợ quá ngưỡng {formatMoney(data.blockThresholdMinor)} nên tạm thời không thể mượn hoặc đặt sách. Thanh toán bớt tiền phạt để mở
              khóa.
            </Alert>
          )}
          <Summary data={data} onPayAll={() => setPaying(data.fines.filter((fine) => remainingOf(fine) > 0))} />

          <div>
            <Tabs value={tab} onChange={(_, value) => setParams({ tab: value })} className="mb-6 border-b border-line">
              <Tab value="fines" label={`Khoản phạt (${data.fines.length})`} />
              <Tab value="payments" label="Lịch sử thanh toán" />
            </Tabs>
            {tab === 'fines' ? <FinesTab data={data} onPay={setPaying} /> : <PaymentsTab key={paymentsVersion} />}
          </div>
        </div>
      )}

      {paying && (
        <PayDialog
          fines={paying}
          onClose={() => setPaying(null)}
          onPaid={() => {
            reload()
            setPaymentsVersion((v) => v + 1)
          }}
        />
      )}
    </div>
  )
}
