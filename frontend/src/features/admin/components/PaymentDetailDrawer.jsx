import Alert from '@mui/material/Alert'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import { CircleCheck, FilePlus2, HandCoins, ShieldCheck, ShieldX, X } from 'lucide-react'
import { useCallback } from 'react'
import { paymentApi } from '../../../api/paymentApi'
import { useApiData } from '../../../api/useApiData'
import Avatar from '../../../components/Avatar'
import StatusChip from '../../../components/StatusChip'
import { formatDateTime } from '../../fines/payment'
import { formatMoney } from '../../membership/format'
import { METHOD_LABELS } from '../../payments/methods'
import { PAYMENT_STATUS, PAYMENT_TYPES } from '../paymentLabels'

// label + look of each timeline step the backend reports
const STEPS = {
  CREATED: { icon: FilePlus2, tone: 'text-muted', label: () => 'Tạo giao dịch' },
  APPROVED: { icon: ShieldCheck, tone: 'text-[#079455] dark:text-[#47cd89]', label: () => 'Cổng thanh toán (giả lập) chấp nhận' },
  DECLINED: { icon: ShieldX, tone: 'text-[#d92d20] dark:text-[#f97066]', label: () => 'Cổng thanh toán (giả lập) từ chối' },
  RECORDED: { icon: HandCoins, tone: 'text-accent', label: (e) => `Ghi nhận tại quầy${e.detail ? ` bởi ${e.detail}` : ''}` },
  APPLIED: { icon: CircleCheck, tone: 'text-[#079455] dark:text-[#47cd89]', label: (_, kind) => (kind === 'FINE' ? 'Trừ vào khoản phạt' : 'Kích hoạt / gia hạn gói') },
}

export default function PaymentDetailDrawer({ code, onClose }) {
  const load = useCallback(() => paymentApi.detail(code), [code])
  const { data, error } = useApiData(load)
  const payment = data?.payment
  const status = payment && PAYMENT_STATUS[payment.status]

  return (
    <Drawer anchor="right" open onClose={onClose} slotProps={{ paper: { className: 'w-full max-w-md' } }}>
      <div className="flex items-start gap-3 border-b border-line p-5">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted">Giao dịch</p>
          <h2 className="truncate font-mono text-base font-semibold">{code}</h2>
          {status && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              <StatusChip tone={status.tone}>{status.label}</StatusChip>
              <StatusChip tone="neutral">{PAYMENT_TYPES[payment.kind]}</StatusChip>
              <StatusChip tone={payment.desk ? 'sky' : 'neutral'}>{payment.desk ? 'Tại quầy' : 'Online'}</StatusChip>
            </div>
          )}
        </div>
        <IconButton onClick={onClose} aria-label="Đóng">
          <X size={18} />
        </IconButton>
      </div>

      <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-5">
        {error && <Alert severity="error">{error.message}</Alert>}
        {!data && !error && <div className="skeleton h-64" aria-hidden="true" />}
        {payment && (
          <>
            <div>
              <p className={`tabular text-3xl font-extrabold tracking-tight ${payment.status === 'FAILED' ? 'text-muted line-through' : ''}`}>
                {formatMoney(payment.amountMinor)}
              </p>
              <p className="mt-1 text-sm text-muted">
                {payment.description} · {METHOD_LABELS[payment.method]}
                {payment.cardLast4 && ` •••• ${payment.cardLast4}`}
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-control border border-line bg-surface-2/60 p-3">
              <Avatar name={payment.memberName} src={payment.memberAvatarUrl} size={36} />
              <div className="min-w-0">
                <p className="truncate font-medium">{payment.memberName}</p>
                <p className="truncate text-xs text-muted">{payment.memberEmail}</p>
              </div>
            </div>

            <section aria-labelledby="payment-timeline">
              <h3 id="payment-timeline" className="mb-3 text-sm font-semibold">
                Dòng thời gian
              </h3>
              <ol className="relative ml-3 border-l border-line">
                {data.timeline.map((event) => {
                  const step = STEPS[event.type]
                  const Icon = step.icon
                  return (
                    <li key={event.type} className="relative pb-5 pl-6 last:pb-0">
                      <span className={`absolute top-0 -left-3 flex size-6 items-center justify-center rounded-full border border-line bg-surface ${step.tone}`}>
                        <Icon size={13} aria-hidden="true" />
                      </span>
                      <p className="text-sm font-medium">{step.label(event, payment.kind)}</p>
                      <p className="tabular text-xs text-muted">{formatDateTime(event.at)}</p>
                    </li>
                  )
                })}
              </ol>
              <p className="mt-3 text-xs text-muted">Cổng thanh toán giả lập trả kết quả ngay, nên các bước diễn ra cùng thời điểm.</p>
            </section>

            {data.note && (
              <section>
                <h3 className="mb-1 text-sm font-semibold">Ghi chú</h3>
                <p className="text-sm">“{data.note}”</p>
              </section>
            )}

            <section aria-labelledby="payment-items">
              <h3 id="payment-items" className="mb-2 text-sm font-semibold">
                {payment.kind === 'FINE' ? 'Các khoản phạt đã trả' : 'Gói đã mua'}
              </h3>
              {data.items.length === 0 ? (
                <p className="text-sm text-muted">Giao dịch thất bại nên không trừ vào khoản nào.</p>
              ) : (
                <ul className="divide-y divide-line rounded-control border border-line">
                  {data.items.map((item, index) => (
                    <li key={index} className="flex items-center gap-3 p-3 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{item.title}</p>
                        <p className="text-xs text-muted">{item.detail}</p>
                      </div>
                      <span className="tabular font-semibold">{formatMoney(item.amountMinor)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </Drawer>
  )
}
