import Alert from '@mui/material/Alert'
import { AlertTriangle, CalendarCheck, ListChecks, ShieldCheck, Store, Wallet } from 'lucide-react'
import { Link } from 'react-router'
import { fineApi } from '../../../api/fineApi'
import { useApiData } from '../../../api/useApiData'
import DataTable from '../../../components/DataTable'
import PageHeader from '../../../components/PageHeader'
import StatusChip from '../../../components/StatusChip'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { formatDay } from '../../loans/format'
import { formatDate, formatMoney } from '../../../lib/format'
import { fineStatus, remainingOf } from '../payment'

function Summary({ data }) {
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
            <p className="mt-3 flex items-center gap-2 text-sm text-muted">
              <Store size={16} aria-hidden="true" /> Thanh toán tiền phạt tại quầy thư viện (tiền mặt hoặc chuyển khoản).
            </p>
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

function FinesList({ data }) {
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

  // the server lists loans still in the grace period with amountMinor 0
  const estimated = data.estimated.filter((item) => item.amountMinor > 0)

  return (
    <div className="flex flex-col gap-8">
      {estimated.length > 0 && (
        <Alert severity="warning" icon={<AlertTriangle size={20} />}>
          <p className="font-semibold">Sách đang quá hạn, chưa trả</p>
          <ul className="mt-1 space-y-0.5">
            {estimated.map((item) => (
              <li key={item.loanId}>
                “{item.bookTitle}”: hạn {formatDay(item.dueDate)}, trễ {item.overdueDays} ngày, phạt tạm tính{' '}
                <strong className="tabular">{formatMoney(item.amountMinor)}</strong>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs">Khoản phạt được ghi nhận và tăng thêm mỗi ngày cho đến khi bạn trả sách tại quầy.</p>
        </Alert>
      )}

      {data.fines.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="Không có khoản phạt nào" message="Hãy tiếp tục trả sách đúng hạn nhé!" />
      ) : (
        <DataTable
          caption="Các khoản phạt"
          columns={columns}
          rows={data.fines}
        />
      )}
    </div>
  )
}

export default function MyFinesPage() {
  const { data, error, loading, reload } = useApiData(fineApi.mine)

  return (
    <div>
      <PageHeader title="Phạt của tôi" description="Khoản phạt trả sách trễ và số tiền còn nợ." />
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
              Bạn đang nợ quá ngưỡng {formatMoney(data.blockThresholdMinor)} nên tạm thời không thể mượn sách. Thanh toán bớt tiền phạt tại
              quầy để mở khóa.
            </Alert>
          )}
          <Summary data={data} />
          <FinesList data={data} />
        </div>
      )}
    </div>
  )
}
