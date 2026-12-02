import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Switch from '@mui/material/Switch'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import {
  ArrowRight,
  BookCheck,
  BookMarked,
  CalendarClock,
  CalendarDays,
  Camera,
  FileText,
  Infinity as InfinityIcon,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useSearchParams } from 'react-router'
import { authApi } from '../../../api/authApi'
import { toApiError } from '../../../api/errors'
import { membershipApi } from '../../../api/membershipApi'
import { useApiData } from '../../../api/useApiData'
import Avatar from '../../../components/Avatar'
import DataTable, { TableSkeleton } from '../../../components/DataTable'
import PageHeader from '../../../components/PageHeader'
import ProgressRing from '../../../components/ProgressRing'
import StatusChip from '../../../components/StatusChip'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { toast } from '../../../lib/toast'
import PasswordField from '../../auth/components/PasswordField'
import PasswordStrength from '../../auth/components/PasswordStrength'
import { sessionRefreshed, userUpdated } from '../../auth/authSlice'
import { formatDate, formatMoney, subscriptionProgress } from '../../membership/format'
import { formatMethod } from '../../payments/methods'

const TABS = [
  { value: 'info', label: 'Thông tin cá nhân' },
  { value: 'security', label: 'Bảo mật' },
  { value: 'plan', label: 'Gói thành viên' },
  { value: 'payments', label: 'Lịch sử thanh toán' },
  { value: 'notifications', label: 'Thông báo' },
]
const MAX_AVATAR_BYTES = 2 * 1024 * 1024
const PHONE_PATTERN = /^(0|\+84)\d{9}$/
const formatDateTime = (instant) => new Date(instant).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })

// errors of a failed save, keyed by field, or { _form: message } for a general one
function errorsOf(apiError) {
  const problem = toApiError(apiError)
  return Object.keys(problem.fieldErrors).length > 0 ? problem.fieldErrors : { _form: problem.message }
}

function AvatarPicker({ user }) {
  const dispatch = useDispatch()
  const input = useRef(null)
  const [uploading, setUploading] = useState(false)

  async function upload(file) {
    if (!file) return
    // quick feedback only: the server checks the real content and size again
    if (file.size > MAX_AVATAR_BYTES) return toast.error('Ảnh tối đa 2 MB.')
    setUploading(true)
    try {
      dispatch(userUpdated(await authApi.uploadAvatar(file)))
      toast.success('Đã cập nhật ảnh đại diện.')
    } catch (apiError) {
      toast.error(toApiError(apiError).message)
    } finally {
      setUploading(false)
      input.current.value = '' // choosing the same file again still triggers onChange
    }
  }

  return (
    <button
      type="button"
      onClick={() => input.current.click()}
      disabled={uploading}
      className="group relative rounded-full focus-visible:ring-2 focus-visible:ring-accent"
      aria-label="Đổi ảnh đại diện"
    >
      <Avatar name={user.fullName} src={user.avatarUrl} size={96} />
      <span
        className={`absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-full bg-black/50 text-xs font-semibold text-white transition-opacity ${
          uploading ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
        }`}
      >
        {uploading ? <CircularProgress size={22} color="inherit" /> : <Camera size={20} aria-hidden="true" />}
        {!uploading && 'Đổi ảnh'}
      </span>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => upload(e.target.files[0])} />
    </button>
  )
}

function ProfileCard({ user, plan }) {
  const stats = useApiData(authApi.stats)
  return (
    <section className="card flex flex-col items-center p-7 text-center lg:sticky lg:top-24">
      <AvatarPicker user={user} />
      <h2 className="mt-4 text-xl font-bold tracking-tight">{user.fullName}</h2>
      <p className="mt-0.5 text-sm break-all text-muted">{user.email}</p>
      <p className="mt-1 text-xs text-muted">Thành viên từ {formatDate(user.createdAt)}</p>
      {plan && <span className="accent-gradient mt-4 rounded-full px-3 py-1 text-xs font-bold text-white shadow-soft">Gói {plan.name}</span>}
      <dl className="mt-6 grid w-full grid-cols-2 gap-3">
        {[
          { icon: BookCheck, label: 'Sách đã đọc', value: stats.data?.booksRead },
          { icon: MessageSquareText, label: 'Đánh giá đã viết', value: stats.data?.reviewsWritten },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="rounded-control border border-line bg-surface-2/60 p-3.5">
            <Icon size={18} className="mx-auto text-accent" aria-hidden="true" />
            <dd className="tabular mt-1.5 text-2xl font-bold">{value ?? '–'}</dd>
            <dt className="text-xs text-muted">{label}</dt>
          </div>
        ))}
      </dl>
    </section>
  )
}

function PersonalInfoTab({ user }) {
  const dispatch = useDispatch()
  const initial = { fullName: user.fullName, phone: user.phone ?? '', address: user.address ?? '' }
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const dirty = Object.keys(initial).some((key) => form[key] !== initial[key])

  async function save(event) {
    event.preventDefault()
    const found = {}
    if (!form.fullName.trim()) found.fullName = 'Họ tên không được để trống'
    if (form.phone.trim() && !PHONE_PATTERN.test(form.phone.replace(/[\s.-]/g, ''))) found.phone = 'Số điện thoại không hợp lệ (VD: 0901234567)'
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setSaving(true)
    try {
      const saved = await authApi.updateProfile(form)
      dispatch(userUpdated(saved))
      setForm({ fullName: saved.fullName, phone: saved.phone ?? '', address: saved.address ?? '' })
      toast.success('Đã lưu thông tin cá nhân.')
    } catch (apiError) {
      setErrors(errorsOf(apiError))
    } finally {
      setSaving(false)
    }
  }

  const field = (name) => ({
    value: form[name],
    onChange: (e) => {
      setForm({ ...form, [name]: e.target.value })
      setErrors({ ...errors, [name]: undefined })
    },
    error: Boolean(errors[name]),
    helperText: errors[name],
  })

  return (
    <form onSubmit={save} noValidate className="flex max-w-xl flex-col gap-4">
      {errors._form && <Alert severity="error">{errors._form}</Alert>}
      <TextField label="Họ tên" required autoComplete="name" {...field('fullName')} />
      <TextField label="Email" value={user.email} disabled helperText="Email dùng để đăng nhập, không thể thay đổi." />
      <TextField label="Số điện thoại" type="tel" autoComplete="tel" {...field('phone')} helperText={errors.phone ?? 'Không bắt buộc'} />
      <TextField label="Địa chỉ" autoComplete="street-address" multiline minRows={2} {...field('address')} helperText={errors.address ?? 'Không bắt buộc'} />
      <div className="flex gap-2">
        <Button type="submit" variant="contained" disabled={!dirty || saving} startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}>
          Lưu thay đổi
        </Button>
        {dirty && (
          <Button onClick={() => setForm(initial)} disabled={saving}>
            Hủy
          </Button>
        )}
      </div>
    </form>
  )
}

function SecurityTab({ user }) {
  const dispatch = useDispatch()
  const empty = { currentPassword: '', newPassword: '', confirmPassword: '' }
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  if (!user.hasPassword) {
    return (
      <Alert severity="info" icon={<ShieldCheck size={20} />} className="max-w-xl">
        Bạn đăng nhập bằng Google nên tài khoản không có mật khẩu riêng. Hãy quản lý bảo mật trong tài khoản Google của bạn.
      </Alert>
    )
  }

  async function save(event) {
    event.preventDefault()
    const found = {}
    if (!form.currentPassword) found.currentPassword = 'Nhập mật khẩu hiện tại'
    if (form.newPassword.length < 8) found.newPassword = 'Mật khẩu mới phải có ít nhất 8 ký tự'
    else if (form.newPassword === form.currentPassword) found.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại'
    if (form.confirmPassword !== form.newPassword) found.confirmPassword = 'Mật khẩu nhập lại không khớp'
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setSaving(true)
    try {
      const { currentPassword, newPassword } = form
      dispatch(sessionRefreshed(await authApi.changePassword({ currentPassword, newPassword })))
      setForm(empty)
      toast.success('Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất.')
    } catch (apiError) {
      const problem = toApiError(apiError)
      // the backend reports the wrong current password and the 72-byte limit under their own names
      if (problem.code === 'WRONG_CURRENT_PASSWORD') setErrors({ currentPassword: problem.message })
      else if (problem.fieldErrors.newPasswordWithinBcryptLimit) setErrors({ newPassword: problem.fieldErrors.newPasswordWithinBcryptLimit })
      else setErrors(errorsOf(apiError))
    } finally {
      setSaving(false)
    }
  }

  const field = (name) => ({
    value: form[name],
    onChange: (e) => {
      setForm({ ...form, [name]: e.target.value })
      setErrors({ ...errors, [name]: undefined })
    },
    error: Boolean(errors[name]),
    helperText: errors[name],
  })

  return (
    <form onSubmit={save} noValidate className="flex max-w-xl flex-col gap-4">
      <div>
        <h3 className="font-semibold">Đổi mật khẩu</h3>
        <p className="mt-1 text-sm text-muted">Sau khi đổi, mọi thiết bị khác đang đăng nhập tài khoản này sẽ bị đăng xuất.</p>
      </div>
      {errors._form && <Alert severity="error">{errors._form}</Alert>}
      <PasswordField label="Mật khẩu hiện tại" autoComplete="current-password" {...field('currentPassword')} />
      <PasswordField label="Mật khẩu mới" autoComplete="new-password" {...field('newPassword')} />
      <PasswordStrength password={form.newPassword} />
      <PasswordField label="Nhập lại mật khẩu mới" autoComplete="new-password" {...field('confirmPassword')} />
      <div>
        <Button type="submit" variant="contained" disabled={saving} startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}>
          Đổi mật khẩu
        </Button>
      </div>
    </form>
  )
}

function SubscriptionSummary({ subscription }) {
  const { plan } = subscription
  const progress = subscriptionProgress(subscription)
  const limits = [
    { icon: BookMarked, value: plan.maxActiveLoans, label: 'cuốn mượn cùng lúc' },
    { icon: CalendarDays, value: plan.loanPeriodDays, label: 'ngày mỗi lần mượn' },
    { icon: RefreshCw, value: plan.maxRenewals, label: 'lần gia hạn' },
    { icon: CalendarClock, value: plan.maxActiveReservations, label: 'cuốn đặt trước' },
  ]

  return (
    <>
      <div className="flex flex-wrap items-center gap-6">
        {progress ? (
          <ProgressRing value={progress.ratio} size={112} label={`Còn ${progress.daysLeft} ngày`}>
            <span className="tabular text-2xl font-extrabold">{progress.daysLeft}</span>
            <span className="text-[11px] text-muted">ngày còn lại</span>
          </ProgressRing>
        ) : (
          <ProgressRing value={1} size={112} label="Không thời hạn">
            <InfinityIcon size={26} className="text-accent" aria-hidden="true" />
            <span className="text-[11px] text-muted">không thời hạn</span>
          </ProgressRing>
        )}
        <div className="min-w-0">
          <p className="text-sm text-muted">Gói hiện tại</p>
          <p className="text-gradient text-[28px] leading-tight font-extrabold tracking-[-0.02em]">{plan.name}</p>
          <p className="mt-1 text-sm text-muted">
            Từ {formatDate(subscription.startsAt)} · Đến {formatDate(subscription.endsAt)}
          </p>
        </div>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {limits.map(({ icon: Icon, value, label }) => (
          <li key={label} className="rounded-control border border-line bg-surface-2/60 p-3.5">
            <Icon size={18} className="text-accent" aria-hidden="true" />
            <p className="tabular mt-2 text-xl font-bold">{value}</p>
            <p className="text-xs text-muted">{label}</p>
          </li>
        ))}
      </ul>
      <Button component={Link} to="/plans" variant="outlined" endIcon={<ArrowRight size={16} />} className="!mt-6">
        {plan.defaultPlan ? 'Xem các gói nâng cấp' : 'Gia hạn hoặc đổi gói'}
      </Button>
    </>
  )
}

function PaymentsTab() {
  const payments = useApiData(authApi.payments)
  if (payments.loading) return <TableSkeleton />
  if (payments.error) return <ErrorState message={payments.error.message} onRetry={payments.reload} />
  if (payments.data.length === 0) return <EmptyState icon={FileText} message="Bạn chưa có giao dịch thanh toán nào." />

  const columns = [
    { key: 'date', header: 'Thời gian', render: (p) => <span className="tabular">{formatDateTime(p.createdAt)}</span> },
    {
      key: 'what',
      header: 'Nội dung',
      render: (p) => (
        <span>
          <span className="block font-medium">{p.description}</span>
          <span className="font-mono text-xs text-muted">{p.code}</span>
        </span>
      ),
    },
    { key: 'method', header: 'Phương thức', render: formatMethod },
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
        rows={payments.data}
        rowKey={(p) => p.code}
        actions={(p) =>
          p.kind === 'FINE' &&
          p.status === 'SUCCEEDED' && (
            <Button component={Link} to={`/me/fines/receipts/${p.code}`} target="_blank" size="small" startIcon={<FileText size={15} />}>
              Biên lai
            </Button>
          )
        }
      />
      <p className="mt-3 text-xs text-muted">Hiển thị tối đa 50 giao dịch gần nhất.</p>
    </>
  )
}

function NotificationsTab({ user }) {
  const dispatch = useDispatch()
  const [saving, setSaving] = useState(false)
  const settings = { dueReminders: user.notifyDueReminders, reservationReady: user.notifyReservationReady }

  async function change(key, value) {
    setSaving(true)
    try {
      dispatch(userUpdated(await authApi.updateNotifications({ ...settings, [key]: value })))
    } catch (apiError) {
      toast.error(toApiError(apiError).message)
    } finally {
      setSaving(false)
    }
  }

  const rows = [
    { key: 'dueReminders', title: 'Nhắc hạn trả', text: 'Chuông báo khi sách còn 3 ngày hoặc ít hơn đến hạn trả, và khi đã quá hạn.' },
    { key: 'reservationReady', title: 'Sách đặt đã sẵn sàng', text: 'Chuông báo khi sách bạn đặt đang được giữ tại quầy, chờ bạn đến nhận.' },
  ]

  return (
    <div className="max-w-xl">
      <ul className="divide-y divide-line rounded-control border border-line">
        {rows.map(({ key, title, text }) => (
          <li key={key} className="flex items-start justify-between gap-4 p-4">
            <div>
              <p id={`notify-${key}`} className="font-semibold">
                {title}
              </p>
              <p className="mt-0.5 text-sm text-muted">{text}</p>
            </div>
            <Switch
              checked={settings[key]}
              disabled={saving}
              onChange={(e) => change(key, e.target.checked)}
              slotProps={{ input: { 'aria-labelledby': `notify-${key}` } }}
            />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">Thông báo hiện trên biểu tượng chuông ở thanh điều hướng. Thư viện không gửi email hay SMS.</p>
    </div>
  )
}

export default function ProfilePage() {
  const user = useSelector((state) => state.auth.user)
  const [params, setParams] = useSearchParams()
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'info'
  const subscription = useApiData(membershipApi.mySubscription)

  return (
    <div>
      <PageHeader title="Hồ sơ của tôi" description="Thông tin tài khoản, bảo mật, gói thành viên và thông báo." />
      <div className="grid items-start gap-6 lg:grid-cols-[300px_1fr]">
        <ProfileCard user={user} plan={subscription.data?.plan} />

        <section className="card min-w-0 p-5 sm:p-7">
          <Tabs value={tab} onChange={(_, value) => setParams({ tab: value })} variant="scrollable" allowScrollButtonsMobile className="mb-7 border-b border-line">
            {TABS.map((t) => (
              <Tab key={t.value} value={t.value} label={t.label} />
            ))}
          </Tabs>
          {/* key: the form starts from the saved values again after the user changes elsewhere */}
          {tab === 'info' && <PersonalInfoTab key={`${user.fullName}|${user.phone}|${user.address}`} user={user} />}
          {tab === 'security' && <SecurityTab user={user} />}
          {tab === 'plan' &&
            (subscription.loading ? (
              <div className="skeleton h-48" aria-hidden="true" />
            ) : subscription.error ? (
              <ErrorState message={subscription.error.message} onRetry={subscription.reload} />
            ) : (
              <SubscriptionSummary subscription={subscription.data} />
            ))}
          {tab === 'payments' && <PaymentsTab />}
          {tab === 'notifications' && <NotificationsTab user={user} />}
        </section>
      </div>
    </div>
  )
}
