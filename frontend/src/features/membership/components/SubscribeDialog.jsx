import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import { X } from 'lucide-react'
import { useState } from 'react'
import { toApiError } from '../../../api/errors'
import { membershipApi } from '../../../api/membershipApi'
import { toast } from '../../../lib/toast'
import { CheckoutStep, ResultStep } from '../../payments/MockCheckout'
import { formatDate, formatMoney } from '../format'

const PERIODS_PER_YEAR = 12
const DAY_MS = 86_400_000

// new end date as the backend computes it: same plan = extend the current end, another plan = start now
function newEndDate(plan, subscription, periods, now) {
  const days = plan.durationDays * periods
  const sameActivePlan = subscription?.plan.id === plan.id && subscription.endsAt
  const from = sameActivePlan ? new Date(subscription.endsAt).getTime() : now
  return new Date(from + days * DAY_MS)
}

function SummaryStep({ plan, billing, subscription, now, onClose, onNext }) {
  const yearly = billing === 'YEAR'
  const periods = yearly ? PERIODS_PER_YEAR : 1
  const amount = yearly ? plan.yearlyPriceMinor : plan.priceMinor
  const renewing = subscription?.plan.id === plan.id
  const leavingPaidPlan = subscription && !subscription.plan.defaultPlan && !renewing

  return (
    <>
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <h2 className="text-lg font-semibold">{renewing ? `Gia hạn gói ${plan.name}` : `Đăng ký gói ${plan.name}`}</h2>
        <button type="button" onClick={onClose} className="rounded-control p-1.5 text-muted hover:text-fg" aria-label="Đóng">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="flex flex-col gap-4 px-6 py-5 text-sm">
        <dl className="rounded-control bg-surface-2 p-4">
          {[
            ['Gói', plan.name],
            ['Kỳ thanh toán', yearly ? `1 năm (${PERIODS_PER_YEAR} kỳ × ${plan.durationDays} ngày)` : `${plan.durationDays} ngày`],
            ['Hiệu lực đến', formatDate(newEndDate(plan, subscription, periods, now).toISOString())],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-1">
              <dt className="text-muted">{label}</dt>
              <dd className="text-right font-medium">{value}</dd>
            </div>
          ))}
          {yearly && (
            <div className="flex justify-between gap-4 py-1">
              <dt className="text-muted">Giá gốc</dt>
              <dd className="tabular text-muted line-through">{formatMoney(plan.priceMinor * PERIODS_PER_YEAR)}</dd>
            </div>
          )}
          <div className="mt-2 flex justify-between gap-4 border-t border-line pt-3">
            <dt className="font-semibold">Tổng thanh toán</dt>
            <dd className="tabular text-lg font-extrabold">{formatMoney(amount)}</dd>
          </div>
        </dl>
        {leavingPaidPlan && (
          <Alert severity="warning">
            Gói {subscription.plan.name} hiện tại sẽ kết thúc ngay khi gói mới bắt đầu và không được hoàn tiền phần còn lại.
          </Alert>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
        <Button onClick={onClose}>Hủy</Button>
        <Button variant="contained" onClick={() => onNext(amount)}>
          Tiến hành thanh toán
        </Button>
      </div>
    </>
  )
}

// plan + billing (PERIOD | YEAR) chosen on the plans page; onPurchased reloads the reader's subscription
export default function SubscribeDialog({ plan, billing, subscription, now, onClose, onPurchased }) {
  const [step, setStep] = useState({ name: 'summary' })

  async function charge(details) {
    try {
      const result = await membershipApi.purchase({ planId: plan.id, billing, ...details })
      setStep({ name: 'result', amount: step.amount, payment: result })
      if (result.status === 'SUCCEEDED') onPurchased()
    } catch (apiError) {
      // rejected before the gateway (plan withdrawn meanwhile...): nothing was recorded
      toast.error(toApiError(apiError).message)
    }
  }

  return (
    <Dialog
      open
      onClose={step.name === 'checkout' ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{ paper: { className: '!overflow-hidden' } }}
    >
      {step.name === 'summary' && (
        <SummaryStep
          plan={plan}
          billing={billing}
          subscription={subscription}
          now={now}
          onClose={onClose}
          onNext={(amount) => setStep({ name: 'checkout', amount })}
        />
      )}
      {step.name === 'checkout' && <CheckoutStep amount={step.amount} onBack={() => setStep({ name: 'summary' })} onResult={charge} />}
      {step.name === 'result' && (
        <ResultStep
          payment={step.payment}
          successMessage={`Gói ${step.payment.planName} có hiệu lực đến ${formatDate(step.payment.subscription?.endsAt)}.`}
          successActions={
            <Button variant="contained" fullWidth onClick={onClose}>
              Hoàn tất
            </Button>
          }
          onRetry={() => setStep({ name: 'checkout', amount: step.amount })}
          onClose={onClose}
        />
      )}
    </Dialog>
  )
}
