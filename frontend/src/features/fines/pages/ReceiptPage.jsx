import Button from '@mui/material/Button'
import { ArrowLeft, Library, Printer } from 'lucide-react'
import { useCallback } from 'react'
import { useSelector } from 'react-redux'
import { Link, useParams } from 'react-router'
import { fineApi } from '../../../api/fineApi'
import { useApiData } from '../../../api/useApiData'
import { ErrorState, LoadingState } from '../../../components/StatusStates'
import { formatMoney } from '../../membership/format'
import { METHOD_LABELS, formatDateTime } from '../payment'

// standalone page (no navbar) so it prints cleanly; "Lưu PDF" is the browser's own print-to-PDF
export default function ReceiptPage() {
  const { code } = useParams()
  const user = useSelector((state) => state.auth.user)
  const load = useCallback(() => fineApi.receipt(code), [code])
  const { data: payment, error, loading, reload } = useApiData(load)

  return (
    <div className="min-h-screen bg-bg px-4 py-10 print:bg-white print:p-0">
      <div className="mx-auto max-w-[640px]">
        <div className="mb-6 flex items-center justify-between print:hidden">
          <Link to="/me/fines?tab=payments" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
            <ArrowLeft size={16} aria-hidden="true" /> Phạt của tôi
          </Link>
          {payment && (
            <Button variant="contained" startIcon={<Printer size={17} />} onClick={() => window.print()}>
              In / Lưu PDF
            </Button>
          )}
        </div>

        {loading && <LoadingState />}
        {error && <ErrorState message={error.code === 'RESOURCE_NOT_FOUND' ? 'Không tìm thấy biên lai.' : error.message} onRetry={reload} />}
        {payment && payment.status !== 'SUCCEEDED' && <ErrorState message="Giao dịch này không thành công nên không có biên lai." />}
        {payment?.status === 'SUCCEEDED' && (
          <article className="card p-8 sm:p-10 print:border-0 print:shadow-none">
            <header className="flex items-start justify-between gap-4 border-b border-line pb-6">
              <div className="flex items-center gap-2.5">
                <span className="accent-gradient flex size-10 items-center justify-center rounded-[10px] text-white print:border print:border-black print:bg-none print:text-black">
                  <Library size={20} aria-hidden="true" />
                </span>
                <div>
                  <p className="font-bold">Thư viện</p>
                  <p className="text-xs text-muted">Biên lai thanh toán tiền phạt</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted">Mã giao dịch</p>
                <p className="tabular font-mono text-sm font-semibold">{payment.code}</p>
              </div>
            </header>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 py-6 text-sm">
              {[
                ['Bạn đọc', user?.fullName],
                ['Email', user?.email],
                ['Thời gian', formatDateTime(payment.createdAt)],
                ['Phương thức', `${METHOD_LABELS[payment.method]}${payment.cardLast4 ? ` •••• ${payment.cardLast4}` : ''}`],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="mt-0.5 truncate font-medium">{value}</dd>
                </div>
              ))}
            </dl>

            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-line text-left text-xs text-muted">
                  <th className="py-2.5 font-medium">Khoản phạt</th>
                  <th className="py-2.5 text-right font-medium">Số tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {payment.items.map((item) => (
                  <tr key={item.fineId}>
                    <td className="py-3 pr-4">
                      <p className="font-medium">{item.bookTitle}</p>
                      <p className="text-xs text-muted">Trả trễ {item.overdueDays} ngày</p>
                    </td>
                    <td className="tabular py-3 text-right">{formatMoney(item.amountMinor)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-fg/80">
                  <td className="pt-4 font-semibold">Tổng đã thanh toán</td>
                  <td className="tabular pt-4 text-right text-xl font-extrabold">{formatMoney(payment.amountMinor)}</td>
                </tr>
              </tfoot>
            </table>

            <p className="mt-10 text-center text-xs text-muted">
              Giao dịch qua cổng thanh toán thử nghiệm của đồ án, không phát sinh thanh toán thật. Cảm ơn bạn đã sử dụng thư viện.
            </p>
          </article>
        )}
      </div>
    </div>
  )
}
