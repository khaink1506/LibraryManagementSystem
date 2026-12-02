import Button from '@mui/material/Button'
import { ArrowRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router'

// plans: active plans from /api/plans; currentPlanId: the reader's plan, or null for visitors.
// Hidden when the reader already has the plan with the highest loan limit.
export default function UpgradeBanner({ plans, currentPlanId }) {
  const top = [...plans].sort((a, b) => b.maxActiveLoans - a.maxActiveLoans)[0]
  if (!top || top.id === currentPlanId) return null

  return (
    <section className="relative isolate overflow-hidden rounded-card bg-[#0b0d12] px-6 py-10 text-white sm:px-10 sm:py-12">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="auth-blob top-[-60%] left-[-10%] bg-[#6366f1]" />
        <div className="auth-blob top-[-30%] right-[-15%] bg-[#ec4899] [animation-delay:-8s]" />
      </div>
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
            <Sparkles size={14} aria-hidden="true" /> Gói thành viên
          </span>
          <h2 className="mt-4 text-[26px] leading-tight font-bold tracking-[-0.02em] sm:text-[32px]">
            Nâng cấp {top.name} – mượn tới {top.maxActiveLoans} cuốn
          </h2>
          <p className="mt-2 text-white/70">
            Mỗi lần mượn {top.loanPeriodDays} ngày, gia hạn {top.maxRenewals} lần và đặt trước tối đa {top.maxActiveReservations} cuốn.
          </p>
        </div>
        <Button
          component={Link}
          to="/plans"
          variant="contained"
          size="large"
          endIcon={<ArrowRight size={18} />}
          className="!shrink-0 !bg-white !bg-none !text-[#0b0d12]"
        >
          Xem các gói
        </Button>
      </div>
    </section>
  )
}
