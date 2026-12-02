import Accordion from '@mui/material/Accordion'
import AccordionDetails from '@mui/material/AccordionDetails'
import AccordionSummary from '@mui/material/AccordionSummary'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import { CalendarClock, Check, ChevronDown, Crown, Gem, RefreshCw, Sparkles, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useLocation } from 'react-router'
import { toApiError } from '../../../api/errors'
import { membershipApi } from '../../../api/membershipApi'
import { useApiData } from '../../../api/useApiData'
import Segmented from '../../../components/Segmented'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { itemVariants, listVariants } from '../../../lib/motion'
import { toast } from '../../../lib/toast'
import { hasRole } from '../../auth/roles'
import SubscribeDialog from '../components/SubscribeDialog'
import { formatDate, formatMoney, subscriptionProgress } from '../format'

const noSubscription = () => Promise.resolve(null)

// the real limits of a plan, as they appear on the cards and in the comparison table
const FEATURES = [
  { label: 'Sách mượn cùng lúc', value: (plan) => `${plan.maxActiveLoans} cuốn` },
  { label: 'Thời gian mỗi lần mượn', value: (plan) => `${plan.loanPeriodDays} ngày` },
  { label: 'Số lần gia hạn', value: (plan) => (plan.maxRenewals > 0 ? `${plan.maxRenewals} lần` : null) },
  { label: 'Phiếu đặt trước', value: (plan) => (plan.maxActiveReservations > 0 ? `${plan.maxActiveReservations} phiếu` : null) },
  { label: 'Thời hạn gói', value: (plan) => (plan.durationDays ? `${plan.durationDays} ngày / kỳ` : 'Không thời hạn') },
]

const FAQ = [
  ['Gói mới có hiệu lực khi nào?', 'Ngay khi thanh toán thành công. Giới hạn mượn và đặt trước của gói mới áp dụng từ lần mượn kế tiếp.'],
  [
    'Đổi sang gói khác thì sao?',
    'Gói mới bắt đầu ngay và gói đang dùng kết thúc, không hoàn tiền phần còn lại. Mua lại đúng gói đang dùng là gia hạn: thời gian được cộng dồn vào ngày hết hạn hiện tại.',
  ],
  ['Hủy gói có được hoàn tiền không?', 'Không. Khi hủy, tài khoản về gói Miễn phí ngay lập tức.'],
  [
    'Sách đang mượn có bị ảnh hưởng khi hạ gói?',
    'Không. Sách đang mượn vẫn giữ đến hạn trả; bạn chỉ chưa mượn thêm được nếu đang mượn nhiều hơn giới hạn của gói mới.',
  ],
  ['Gói có tự gia hạn không?', 'Không. Khi hết hạn, tài khoản tự về gói Miễn phí. Bạn có thể gia hạn bất cứ lúc nào trước đó.'],
]

// the paid plan in the middle of the price range ("most popular" badge)
function popularPlanId(plans) {
  const paid = plans.filter((plan) => !plan.defaultPlan)
  return paid.length > 0 ? paid[Math.floor(paid.length / 2)].id : null
}

function Price({ plan, billing }) {
  if (plan.defaultPlan) {
    return (
      <p className="flex items-baseline gap-1.5">
        <span className="text-[36px] font-extrabold tracking-[-0.03em]">Miễn phí</span>
      </p>
    )
  }
  const yearly = billing === 'YEAR'
  return (
    <div>
      <p className="flex items-baseline gap-1.5">
        <span className="tabular text-[36px] font-extrabold tracking-[-0.03em]">{formatMoney(yearly ? plan.yearlyPriceMinor : plan.priceMinor)}</span>
        <span className="text-sm text-muted">/ {yearly ? 'năm' : `${plan.durationDays} ngày`}</span>
      </p>
      {yearly && <p className="tabular text-xs text-muted line-through">{formatMoney(plan.priceMinor * 12)}</p>}
    </div>
  )
}

function PlanCard({ plan, billing, popular, currentPlan, isReader, onChoose }) {
  const location = useLocation()
  const isCurrent = currentPlan?.id === plan.id

  let cta
  if (!isReader) {
    cta = plan.defaultPlan ? null : (
      <Button component={Link} to="/login" state={{ from: location.pathname }} variant={popular ? 'contained' : 'outlined'} fullWidth size="large">
        Đăng ký
      </Button>
    )
  } else if (isCurrent) {
    cta = (
      <Button variant="outlined" fullWidth size="large" disabled>
        Gói hiện tại
      </Button>
    )
  } else if (plan.defaultPlan) {
    cta = null // going back to free = "Hủy gói" in the current plan panel
  } else {
    const upgrade = !currentPlan || plan.priceMinor > currentPlan.priceMinor
    cta = (
      <Button variant={popular ? 'contained' : 'outlined'} fullWidth size="large" onClick={() => onChoose(plan)}>
        {upgrade ? 'Nâng cấp' : 'Chuyển gói'}
      </Button>
    )
  }

  return (
    <motion.li
      variants={itemVariants}
      className={`card relative flex flex-col p-7 ${popular ? '!border-2 !border-accent shadow-lift lg:-my-3 lg:py-10' : ''} ${
        isCurrent ? 'ring-2 ring-accent/20' : ''
      }`}
    >
      {popular && (
        <span className="accent-gradient absolute -top-3.5 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap text-white shadow-soft">
          <Sparkles size={13} aria-hidden="true" /> Phổ biến nhất
        </span>
      )}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{plan.name}</h2>
        {isCurrent && <span className="chip chip-sky">Đang dùng</span>}
      </div>
      <div className="mt-4">
        <Price plan={plan} billing={billing} />
      </div>
      {plan.description && <p className="mt-2 text-sm text-muted">{plan.description}</p>}
      <hr className="my-6 border-line" />
      <ul className="flex flex-1 flex-col gap-3">
        {FEATURES.map(({ label, value }) => {
          const text = value(plan)
          return (
            <li key={label} className={`flex items-start gap-3 text-sm ${text ? '' : 'text-muted'}`}>
              <span
                className={`mt-px flex size-5 shrink-0 items-center justify-center rounded-full ${text ? 'bg-accent/10 text-accent' : 'bg-surface-2 text-muted'}`}
              >
                {text ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : <X size={12} strokeWidth={3} aria-hidden="true" />}
              </span>
              <span>
                {label}
                {text && <strong className="font-semibold">: {text}</strong>}
              </span>
            </li>
          )
        })}
      </ul>
      {cta && <div className="mt-7">{cta}</div>}
    </motion.li>
  )
}

function CurrentPlanPanel({ subscription, onRenew, onCancel }) {
  const progress = subscriptionProgress(subscription)
  return (
    <section className="card mb-12 flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
      <span className="accent-gradient flex size-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-soft">
        <Crown size={22} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted">Gói hiện tại của bạn</p>
        <p className="text-xl font-bold">{subscription.plan.name}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <CalendarClock size={15} aria-hidden="true" />
          {formatDate(subscription.startsAt)} → {formatDate(subscription.endsAt)}
        </p>
        {progress && (
          <div className="mt-3 max-w-md">
            <div
              className="h-2 overflow-hidden rounded-full bg-surface-2"
              role="progressbar"
              aria-valuenow={Math.round(progress.ratio * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Thời gian còn lại của gói"
            >
              <motion.div
                className="accent-gradient h-full rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(0, progress.ratio) * 100}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
            <p className="mt-1.5 text-xs text-muted">Còn {progress.daysLeft} ngày</p>
          </div>
        )}
      </div>
      <div className="flex gap-2 sm:flex-col">
        <Button variant="contained" startIcon={<RefreshCw size={16} />} onClick={onRenew}>
          Gia hạn
        </Button>
        <Button color="error" onClick={onCancel}>
          Hủy gói
        </Button>
      </div>
    </section>
  )
}

function CancelDialog({ subscription, onClose, onCancelled }) {
  const [submitting, setSubmitting] = useState(false)

  async function cancel() {
    setSubmitting(true)
    try {
      await membershipApi.cancelSubscription()
      toast.success('Đã hủy gói. Tài khoản của bạn đã về gói Miễn phí.')
      onCancelled()
    } catch (apiError) {
      toast.error(toApiError(apiError).message)
      setSubmitting(false)
    }
  }

  return (
    <Dialog open onClose={submitting ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Hủy gói {subscription.plan.name}?</DialogTitle>
      <DialogContent className="flex flex-col gap-2 text-sm text-muted">
        <p>Tài khoản về gói Miễn phí ngay lập tức và không được hoàn tiền thời gian còn lại ({formatDate(subscription.endsAt)}).</p>
        <p>Sách đang mượn vẫn giữ đến hạn trả, nhưng bạn chỉ mượn thêm được trong giới hạn của gói Miễn phí.</p>
      </DialogContent>
      <DialogActions className="!px-6 !pb-5">
        <Button onClick={onClose} disabled={submitting}>
          Giữ gói
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={cancel}
          disabled={submitting}
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : null}
        >
          Hủy gói
        </Button>
      </DialogActions>
    </Dialog>
  )
}

function ComparisonTable({ plans, currentPlanId, billing }) {
  const rows = [
    {
      label: 'Giá',
      value: (plan) =>
        plan.defaultPlan ? 'Miễn phí' : billing === 'YEAR' ? `${formatMoney(plan.yearlyPriceMinor)} / năm` : `${formatMoney(plan.priceMinor)} / ${plan.durationDays} ngày`,
    },
    ...FEATURES,
  ]
  return (
    <section className="mt-20">
      <h2 className="mb-6 text-center text-[24px] font-bold tracking-[-0.02em]">So sánh các gói</h2>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <caption className="sr-only">So sánh quyền lợi các gói thành viên</caption>
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className="px-5 py-4 text-left font-medium text-muted">
                Quyền lợi
              </th>
              {plans.map((plan) => (
                <th key={plan.id} scope="col" className={`px-5 py-4 text-center font-semibold ${plan.id === currentPlanId ? 'bg-accent/10 text-accent' : ''}`}>
                  {plan.name}
                  {plan.id === currentPlanId && <span className="block text-[11px] font-medium">Đang dùng</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map(({ label, value }) => (
              <tr key={label}>
                <th scope="row" className="px-5 py-3.5 text-left font-medium">
                  {label}
                </th>
                {plans.map((plan) => {
                  const text = value(plan)
                  return (
                    <td key={plan.id} className={`tabular px-5 py-3.5 text-center ${plan.id === currentPlanId ? 'bg-accent/5' : ''}`}>
                      {text ?? <X size={16} className="mx-auto text-muted" aria-label="Không có" />}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Faq() {
  return (
    <section className="mx-auto mt-20 max-w-3xl">
      <h2 className="mb-6 text-center text-[24px] font-bold tracking-[-0.02em]">Câu hỏi thường gặp</h2>
      <div className="card overflow-hidden">
        {FAQ.map(([question, answer]) => (
          <Accordion key={question} disableGutters elevation={0} className="!rounded-none !border-0 !border-b !border-line !bg-transparent before:!hidden last:!border-b-0">
            <AccordionSummary expandIcon={<ChevronDown size={18} />} className="!px-5">
              <span className="font-semibold">{question}</span>
            </AccordionSummary>
            <AccordionDetails className="!px-5 !pt-0 text-sm text-muted">{answer}</AccordionDetails>
          </Accordion>
        ))}
      </div>
    </section>
  )
}

export default function PlansPage() {
  const user = useSelector((state) => state.auth.user)
  const isReader = hasRole(user, 'MEMBER')
  const plans = useApiData(membershipApi.plans)
  const subscription = useApiData(isReader ? membershipApi.mySubscription : noSubscription)
  const [billing, setBilling] = useState('PERIOD')
  const [buying, setBuying] = useState(null)
  const [cancelling, setCancelling] = useState(false)
  // fixed per visit: end dates and "days left" are computed from it
  const [now] = useState(() => Date.now())

  const sorted = plans.data ? [...plans.data].sort((a, b) => a.priceMinor - b.priceMinor) : []
  const popularId = popularPlanId(sorted)
  const current = subscription.data
  const hasPaidPlan = current && !current.plan.defaultPlan

  return (
    <div>
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <h1 className="text-[34px] leading-tight font-extrabold tracking-[-0.03em] sm:text-[42px]">
          Chọn gói <span className="text-gradient">phù hợp</span> với bạn
        </h1>
        <p className="mt-3 text-muted sm:text-[17px]">Mọi tài khoản bắt đầu với gói Miễn phí. Nâng cấp để mượn nhiều sách hơn, lâu hơn.</p>
        <div className="mt-7 flex items-center justify-center gap-3">
          <Segmented
            id="billing"
            label="Kỳ thanh toán"
            value={billing}
            onChange={setBilling}
            options={[
              { value: 'PERIOD', label: 'Theo kỳ' },
              { value: 'YEAR', label: 'Theo năm' },
            ]}
          />
          <span className={`chip chip-green transition-opacity ${billing === 'YEAR' ? 'opacity-100' : 'opacity-50'}`}>Tiết kiệm 20%</span>
        </div>
      </div>

      {hasPaidPlan && (
        <CurrentPlanPanel subscription={current} onRenew={() => setBuying(current.plan)} onCancel={() => setCancelling(true)} />
      )}

      {plans.loading && (
        <div className="grid gap-5 lg:grid-cols-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-[460px]" />
          ))}
        </div>
      )}
      {plans.error && <ErrorState message={plans.error.message} onRetry={plans.reload} />}
      {plans.data &&
        (sorted.length === 0 ? (
          <EmptyState icon={Gem} message="Chưa có gói nào." />
        ) : (
          <>
            <motion.ul
              variants={listVariants}
              initial="hidden"
              animate="show"
              className={`grid items-center gap-6 pt-4 md:grid-cols-2 ${sorted.length >= 3 ? 'lg:grid-cols-3' : ''}`}
            >
              {sorted.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  billing={billing}
                  popular={plan.id === popularId}
                  currentPlan={current?.plan}
                  isReader={isReader}
                  onChoose={setBuying}
                />
              ))}
            </motion.ul>
            <ComparisonTable plans={sorted} currentPlanId={current?.plan.id} billing={billing} />
          </>
        ))}

      <Faq />

      {buying && (
        <SubscribeDialog
          plan={buying}
          billing={billing}
          subscription={current}
          now={now}
          onClose={() => setBuying(null)}
          onPurchased={subscription.reload}
        />
      )}
      {cancelling && (
        <CancelDialog
          subscription={current}
          onClose={() => setCancelling(false)}
          onCancelled={() => {
            setCancelling(false)
            subscription.reload()
          }}
        />
      )}
    </div>
  )
}
