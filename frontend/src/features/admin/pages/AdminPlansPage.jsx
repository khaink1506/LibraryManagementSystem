import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import { Gem, Pencil, Plus, Trash2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { toApiError } from '../../../api/errors'
import { membershipApi } from '../../../api/membershipApi'
import { useApiData } from '../../../api/useApiData'
import PageHeader from '../../../components/PageHeader'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import StatusChip from '../../../components/StatusChip'
import { itemVariants, listVariants } from '../../../lib/motion'
import { toast } from '../../../lib/toast'
import { formatDuration, formatPrice } from '../../membership/format'
import PlanFormDialog from '../components/PlanFormDialog'
import SubscriptionsTable from '../components/SubscriptionsTable'

function Limit({ value, label }) {
  return (
    <div className="rounded-control bg-surface-2 px-3 py-2">
      <p className="tabular font-bold">{value}</p>
      <p className="text-[11px] text-muted">{label}</p>
    </div>
  )
}

// the server refuses a plan that was ever used (409 PLAN_IN_USE); its message says to deactivate it instead
function DeletePlanDialog({ plan, onClose, onDeleted }) {
  const [state, setState] = useState({ busy: false, error: null })
  async function submit() {
    setState({ busy: true, error: null })
    try {
      await membershipApi.deletePlan(plan.id)
      onDeleted()
    } catch (apiError) {
      setState({ busy: false, error: toApiError(apiError) })
    }
  }
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Xóa gói "{plan.name}"?</DialogTitle>
      <DialogContent className="flex flex-col gap-3 text-sm">
        <p>Chỉ xóa được gói chưa ai từng đăng ký hay thanh toán (ví dụ gói tạo nhầm). Gói đã có người dùng thì hãy tắt "Đang cung cấp" thay vì xóa.</p>
        {state.error && <Alert severity="error">{state.error.message}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Hủy</Button>
        <Button variant="contained" color="error" onClick={submit} disabled={state.busy}>
          Xóa gói
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default function AdminPlansPage() {
  const plans = useApiData(membershipApi.adminPlans)
  // { plan: null } to create, { plan } to edit
  const [dialog, setDialog] = useState(null)
  const [deleting, setDeleting] = useState(null)

  async function save(values) {
    if (dialog.plan) await membershipApi.updatePlan(dialog.plan.id, values)
    else await membershipApi.createPlan(values)
    setDialog(null)
    toast.success('Đã lưu gói thành viên.')
    plans.reload()
  }

  return (
    <div>
      <PageHeader
        title="Gói thành viên"
        description="Giá và hạn mức mượn của từng gói. Bạn đọc tự mua online, hoặc admin gán gói trong trang Người dùng."
        actions={
          <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setDialog({ plan: null })}>
            Thêm gói
          </Button>
        }
      />
      {plans.loading && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-64" />
          ))}
        </div>
      )}
      {plans.error && <ErrorState message={plans.error.message} onRetry={plans.reload} />}
      {plans.data &&
        !plans.loading &&
        (plans.data.length === 0 ? (
          <EmptyState icon={Gem} message="Chưa có gói nào." />
        ) : (
          <motion.ul variants={listVariants} initial="hidden" animate="show" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {plans.data.map((plan) => (
              <motion.li key={plan.id} variants={itemVariants} className={`card flex flex-col p-6 ${plan.active ? '' : 'opacity-70'}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="rounded-md bg-surface-2 px-2 py-0.5 text-xs font-semibold text-muted">{plan.code}</code>
                  {plan.defaultPlan && <StatusChip tone="sky">Mặc định</StatusChip>}
                  <span className="ml-auto">
                    {plan.active ? <StatusChip tone="green">Đang cung cấp</StatusChip> : <StatusChip tone="neutral">Ngừng</StatusChip>}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-semibold">{plan.name}</h2>
                <p className="mt-1 flex items-baseline gap-1.5">
                  <span className="tabular text-2xl font-extrabold tracking-tight">{formatPrice(plan.priceMinor)}</span>
                  <span className="text-sm text-muted">/ {formatDuration(plan.durationDays)}</span>
                </p>
                {plan.priceMinor > 0 && (
                  <p className="mt-0.5 text-sm text-muted">
                    Năm: <span className="tabular font-medium text-fg">{formatPrice(plan.yearlyPriceMinor)}</span>
                    {plan.yearlyPriceAuto && ' (tự tính)'}
                  </p>
                )}
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <Limit value={plan.maxActiveLoans} label="cuốn mượn cùng lúc" />
                  <Limit value={plan.loanPeriodDays} label="ngày mỗi lần mượn" />
                  <Limit value={plan.maxRenewals} label="lần gia hạn" />
                  <Limit value={plan.maxActiveReservations} label="cuốn đặt trước" />
                </div>
                <div className="mt-auto flex justify-end gap-2 border-t border-line pt-4">
                  {!plan.defaultPlan && (
                    <Button size="small" color="error" startIcon={<Trash2 size={15} />} onClick={() => setDeleting(plan)}>
                      Xóa
                    </Button>
                  )}
                  <Button size="small" variant="outlined" startIcon={<Pencil size={15} />} onClick={() => setDialog({ plan })}>
                    Sửa gói
                  </Button>
                </div>
              </motion.li>
            ))}
          </motion.ul>
        ))}
      <div className="mt-10">
        <SubscriptionsTable plans={plans.data} />
      </div>

      {dialog && <PlanFormDialog plan={dialog.plan} onClose={() => setDialog(null)} onSubmit={save} />}
      {deleting && (
        <DeletePlanDialog
          plan={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            toast.success(`Đã xóa gói "${deleting.name}".`)
            setDeleting(null)
            plans.reload()
          }}
        />
      )}
    </div>
  )
}
