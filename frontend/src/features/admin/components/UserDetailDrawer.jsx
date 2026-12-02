import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import { X } from 'lucide-react'
import { useCallback, useState } from 'react'
import { toApiError } from '../../../api/errors'
import { fineApi } from '../../../api/fineApi'
import { loanApi } from '../../../api/loanApi'
import { membershipApi } from '../../../api/membershipApi'
import { useApiData } from '../../../api/useApiData'
import { userApi } from '../../../api/userApi'
import Avatar from '../../../components/Avatar'
import StatusChip from '../../../components/StatusChip'
import { ROLE_LABELS, ROLE_TONES } from '../../auth/roles'
import { formatDay, loanStatus } from '../../desk/loanFormat'
import { METHOD_LABELS, fineStatus, formatDateTime, remainingOf } from '../../fines/payment'
import { formatDate, formatMoney, formatPrice } from '../../membership/format'
import { LoginType } from './userBadges'

const TABS = [
  { value: 'profile', label: 'Hồ sơ' },
  { value: 'loans', label: 'Lượt mượn' },
  { value: 'fines', label: 'Phạt' },
  { value: 'payments', label: 'Thanh toán' },
]

function Placeholder({ state, empty }) {
  if (state.error) return <Alert severity="error">{state.error.message}</Alert>
  if (!state.data) return <div className="skeleton h-40" aria-hidden="true" />
  return <p className="py-8 text-center text-sm text-muted">{empty}</p>
}

// contact details, role and plan; changes call onChanged so the list behind the drawer refreshes
function ProfileTab({ row, isSelf, onChanged }) {
  const { user } = row
  const loadSubscription = useCallback(() => membershipApi.userSubscription(user.id), [user.id])
  const subscription = useApiData(loadSubscription)
  const plans = useApiData(membershipApi.adminPlans)
  const [role, setRole] = useState(user.role)
  const [planId, setPlanId] = useState('')
  const [message, setMessage] = useState(null)

  async function run(action, success) {
    setMessage(null)
    try {
      await action()
      setMessage({ severity: 'success', text: success })
      onChanged()
    } catch (apiError) {
      setMessage({ severity: 'error', text: toApiError(apiError).message })
    }
  }

  const current = subscription.data
  const details = [
    ['Email', user.email],
    ['Điện thoại', user.phone ?? '—'],
    ['Địa chỉ', user.address ?? '—'],
    ['Ngày tham gia', formatDate(user.createdAt)],
    ['Đăng nhập', <LoginType key="login" googleLinked={row.googleLinked} withLabel />],
  ]

  return (
    <div className="flex flex-col gap-6">
      {message && <Alert severity={message.severity}>{message.text}</Alert>}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        {details.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted">{label}</dt>
            <dd className="min-w-0 break-words">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">Vai trò</h3>
        <div className="flex gap-2">
          <TextField select size="small" className="flex-1" value={role} disabled={isSelf} onChange={(e) => setRole(e.target.value)} aria-label="Vai trò">
            {Object.entries(ROLE_LABELS).map(([value, label]) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </TextField>
          <Button
            variant="outlined"
            disabled={isSelf || role === user.role}
            onClick={() => run(() => userApi.changeRole(user.id, role), 'Đã đổi vai trò. Có hiệu lực khi người dùng làm mới phiên (tối đa 15 phút).')}
          >
            Lưu
          </Button>
        </div>
        {isSelf && <p className="text-xs text-muted">Bạn không thể đổi vai trò của chính mình.</p>}
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">Gói thành viên</h3>
        {current ? (
          <p className="text-sm">
            Đang dùng <strong>{current.plan.name}</strong> · hết hạn: {formatDate(current.endsAt)}
          </p>
        ) : (
          <Placeholder state={subscription} empty="" />
        )}
        <div className="flex gap-2">
          <TextField select size="small" className="flex-1" label="Gán gói" value={planId} onChange={(e) => setPlanId(e.target.value)}>
            {(plans.data ?? [])
              .filter((plan) => plan.active)
              .map((plan) => (
                <MenuItem key={plan.id} value={plan.id}>
                  {plan.name} — {formatPrice(plan.priceMinor)}
                </MenuItem>
              ))}
          </TextField>
          <Button
            variant="contained"
            disabled={planId === ''}
            onClick={() => run(() => membershipApi.assignPlan(user.id, planId).then(subscription.reload), 'Đã gán gói.')}
          >
            Gán
          </Button>
        </div>
        <p className="text-xs text-muted">Gán lại đúng gói đang dùng sẽ cộng thêm thời hạn. Gán gói khác sẽ thay gói hiện tại ngay lập tức.</p>
      </section>
    </div>
  )
}

function LoansTab({ userId }) {
  const load = useCallback(() => loanApi.deskLoans({ userId, size: 50 }), [userId])
  const loans = useApiData(load)
  const rows = loans.data?.content ?? []
  if (rows.length === 0) return <Placeholder state={loans} empty="Chưa mượn sách nào." />
  return (
    <ul className="divide-y divide-line">
      {rows.map(({ loan, fineMinor, fineEstimated }) => {
        const status = loanStatus(loan)
        return (
          <li key={loan.id} className="flex items-start gap-3 py-2.5 text-sm">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{loan.bookTitle}</p>
              <p className="text-xs text-muted">
                Mượn {formatDate(loan.borrowedAt)} · hạn {formatDay(loan.dueDate)}
                {loan.returnedAt && ` · trả ${formatDate(loan.returnedAt)}`}
                {fineMinor > 0 && ` · phạt ${formatMoney(fineMinor)}${fineEstimated ? ' (tạm tính)' : ''}`}
              </p>
            </div>
            <StatusChip tone={status.tone}>{status.label}</StatusChip>
          </li>
        )
      })}
      {loans.data.totalElements > rows.length && <li className="py-2 text-xs text-muted">Hiển thị {rows.length}/{loans.data.totalElements} lượt gần nhất.</li>}
    </ul>
  )
}

function FinesTab({ userId }) {
  const load = useCallback(() => fineApi.list({ userId, size: 50 }), [userId])
  const fines = useApiData(load)
  const rows = fines.data?.content ?? []
  if (rows.length === 0) return <Placeholder state={fines} empty="Không có khoản phạt nào." />
  return (
    <ul className="divide-y divide-line">
      {rows.map((fine) => {
        const status = fineStatus(fine)
        return (
          <li key={fine.id} className="flex items-start gap-3 py-2.5 text-sm">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{fine.bookTitle}</p>
              <p className="tabular text-xs text-muted">
                Trễ {fine.overdueDays} ngày · {formatMoney(fine.amountMinor)} · còn {formatMoney(remainingOf(fine))} · {formatDate(fine.createdAt)}
              </p>
            </div>
            <StatusChip tone={status.tone}>{status.label}</StatusChip>
          </li>
        )
      })}
    </ul>
  )
}

function PaymentsTab({ userId }) {
  const load = useCallback(() => userApi.payments(userId), [userId])
  const payments = useApiData(load)
  if (!payments.data?.length) return <Placeholder state={payments} empty="Chưa có thanh toán nào." />
  return (
    <ul className="divide-y divide-line">
      {payments.data.map((p) => (
        <li key={p.code} className="flex items-start gap-3 py-2.5 text-sm">
          <div className="min-w-0 flex-1">
            <p className="font-medium">{p.description}</p>
            <p className="text-xs text-muted">
              {formatDateTime(p.createdAt)} · {METHOD_LABELS[p.method]} · {p.code}
            </p>
          </div>
          <span className="text-right">
            <span className="tabular block font-semibold">{formatMoney(p.amountMinor)}</span>
            {p.status === 'FAILED' && <StatusChip tone="red">Thất bại</StatusChip>}
          </span>
        </li>
      ))}
    </ul>
  )
}

// row: AdminUserRow; tab: which tab to open first
export default function UserDetailDrawer({ row, tab: initialTab = 'profile', isSelf, onClose, onChanged }) {
  const [tab, setTab] = useState(initialTab)
  const { user } = row
  return (
    <Drawer anchor="right" open onClose={onClose} slotProps={{ paper: { className: 'w-full max-w-xl' } }}>
      <div className="flex items-start gap-3 border-b border-line p-5">
        <Avatar name={user.fullName} src={user.avatarUrl} size={48} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold">{user.fullName}</h2>
          <p className="truncate text-sm text-muted">{user.email}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <StatusChip tone={ROLE_TONES[user.role]}>{ROLE_LABELS[user.role]}</StatusChip>
            {row.enabled ? <StatusChip tone="green">Hoạt động</StatusChip> : <StatusChip tone="red">Đã khóa</StatusChip>}
            <StatusChip tone="sky">Gói {row.planName}</StatusChip>
          </div>
        </div>
        <IconButton onClick={onClose} aria-label="Đóng">
          <X size={18} />
        </IconButton>
      </div>
      <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" className="border-b border-line px-3">
        {TABS.map((t) => (
          <Tab key={t.value} value={t.value} label={t.label} />
        ))}
      </Tabs>
      <div className="flex-1 overflow-y-auto p-5">
        {tab === 'profile' && <ProfileTab row={row} isSelf={isSelf} onChanged={onChanged} />}
        {tab === 'loans' && <LoansTab userId={user.id} />}
        {tab === 'fines' && <FinesTab userId={user.id} />}
        {tab === 'payments' && <PaymentsTab userId={user.id} />}
      </div>
    </Drawer>
  )
}
