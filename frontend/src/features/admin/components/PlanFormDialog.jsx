import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Switch from '@mui/material/Switch'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import TextField from '@mui/material/TextField'
import { toApiError } from '../../../api/errors'
import { formatPrice } from '../../membership/format'

const NUMBER_FIELDS = ['priceMinor', 'yearlyPriceMinor', 'durationDays', 'maxActiveLoans', 'loanPeriodDays', 'maxRenewals', 'maxActiveReservations']

// mirrors MembershipMapper.yearlyPrice (12 periods at 20% off, rounded to 1.000đ), only to show the automatic value
function autoYearlyPrice(price) {
  const discounted = Math.floor((price * 12 * 8) / 10)
  const rounded = Math.floor((discounted + 500) / 1000) * 1000
  return rounded > 0 ? rounded : discounted
}
const EMPTY = {
  code: '',
  name: '',
  description: '',
  priceMinor: '0',
  yearlyPriceMinor: '', // empty = automatic
  durationDays: '30',
  maxActiveLoans: '5',
  loanPeriodDays: '21',
  maxRenewals: '2',
  maxActiveReservations: '5',
  active: true,
}
const CODE_TO_FIELD = { PLAN_CODE_TAKEN: 'code', PLAN_CODE_REQUIRED: 'code', PLAN_DURATION_REQUIRED: 'durationDays' }
// the backend's cross-field check is reported under its method name; show it on the yearly price field
const FIELD_ALIASES = { yearlyPriceWithinTwelvePeriods: 'yearlyPriceMinor' }

// plan: null to create, or a PlanResponse to edit
export default function PlanFormDialog({ plan, onClose, onSubmit }) {
  const [form, setForm] = useState(() =>
    plan
      ? {
          ...Object.fromEntries(Object.keys(EMPTY).map((key) => [key, plan[key] ?? (key === 'active' ? true : '')])),
          yearlyPriceMinor: plan.yearlyPriceAuto ? '' : String(plan.yearlyPriceMinor),
        }
      : EMPTY,
  )
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const isDefault = plan?.defaultPlan

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    const body = { ...form }
    NUMBER_FIELDS.forEach((key) => (body[key] = form[key] === '' ? null : Number(form[key])))
    try {
      await onSubmit(body)
    } catch (apiError) {
      const parsed = toApiError(apiError)
      const field = CODE_TO_FIELD[parsed.code]
      const fieldErrors = Object.fromEntries(Object.entries(parsed.fieldErrors).map(([name, message]) => [FIELD_ALIASES[name] ?? name, message]))
      setError(field ? { ...parsed, fieldErrors: { [field]: parsed.message } } : { ...parsed, fieldErrors })
      setSubmitting(false)
    }
  }

  const fieldError = (name) => error?.fieldErrors[name]
  // helperText is taken out of props: spread last, it would hide the field's error message
  const field = (name, label, { helperText, ...props } = {}) => (
    <TextField
      label={label}
      value={form[name]}
      onChange={(event) => setForm({ ...form, [name]: event.target.value })}
      error={Boolean(fieldError(name))}
      helperText={fieldError(name) ?? helperText}
      {...props}
    />
  )
  const hasFieldErrors = error && Object.keys(error.fieldErrors).length > 0

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>{plan ? `Sửa gói "${plan.name}"` : 'Thêm gói thành viên'}</DialogTitle>
        <DialogContent className="flex flex-col gap-4 pt-2">
          {error && !hasFieldErrors && <Alert severity="error">{error.message}</Alert>}
          {isDefault && <Alert severity="info">Gói mặc định luôn hoạt động và không có thời hạn.</Alert>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* the code identifies the plan and never changes after creation */}
            {field('code', 'Mã gói', { disabled: Boolean(plan), required: true, margin: 'dense', helperText: 'VD: STANDARD, PREMIUM' })}
            {field('name', 'Tên gói', { required: true, margin: 'dense' })}
            {field('priceMinor', 'Giá mỗi kỳ (VND)', { type: 'number' })}
            {field('yearlyPriceMinor', 'Giá năm (VND)', {
              type: 'number',
              placeholder: form.priceMinor === '' ? '' : String(autoYearlyPrice(Number(form.priceMinor))),
              helperText: `Để trống = tự tính (12 kỳ giảm 20%: ${form.priceMinor === '' ? '…' : formatPrice(autoYearlyPrice(Number(form.priceMinor)))})`,
              slotProps: { inputLabel: { shrink: true } },
            })}
            {field('durationDays', 'Thời hạn (ngày)', { type: 'number', disabled: isDefault })}
            {field('maxActiveLoans', 'Số sách mượn tối đa', { type: 'number' })}
            {field('loanPeriodDays', 'Số ngày mỗi lần mượn', { type: 'number' })}
            {field('maxRenewals', 'Số lần gia hạn tối đa', { type: 'number' })}
            {field('maxActiveReservations', 'Số sách đặt trước tối đa', { type: 'number', helperText: '0 = không cho đặt trước' })}
          </div>
          {field('description', 'Mô tả', { multiline: true, minRows: 2 })}
          <FormControlLabel
            label="Đang cung cấp"
            control={
              <Switch checked={form.active} disabled={isDefault} onChange={(event) => setForm({ ...form, active: event.target.checked })} />
            }
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Hủy</Button>
          <Button type="submit" variant="contained" disabled={submitting}>
            Lưu
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
