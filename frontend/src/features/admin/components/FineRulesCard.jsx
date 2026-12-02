import Button from '@mui/material/Button'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import { Coins, Save } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { toApiError } from '../../../api/errors'
import { policyApi } from '../../../api/policyApi'
import { useApiData } from '../../../api/useApiData'
import { toast } from '../../../lib/toast'
import { formatMoney } from '../../membership/format'

const FIELDS = [
  { name: 'finePerDayMinor', label: 'Tiền phạt mỗi ngày trễ', unit: 'đ' },
  { name: 'fineCapMinor', label: 'Mức phạt tối đa mỗi lượt', unit: 'đ' },
  { name: 'fineGraceDays', label: 'Số ngày ân hạn', unit: 'ngày' },
]
const EXAMPLE_DAYS = 10

// same formula as the backend's FineCalculator, for the live example only (the server computes real fines)
const fineFor = (days, { finePerDayMinor, fineGraceDays, fineCapMinor }) =>
  Math.min(Math.max(0, days - fineGraceDays) * finePerDayMinor, fineCapMinor)

// edits the fine fields of the shared library policy; the other policy fields are sent back unchanged
function RulesForm({ policy, onSaved }) {
  const [values, setValues] = useState(() => Object.fromEntries(FIELDS.map(({ name }) => [name, String(policy[name])])))
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const numbers = Object.fromEntries(Object.entries(values).map(([name, value]) => [name, value === '' ? null : Number(value)]))
  const complete = Object.values(numbers).every((n) => n !== null && n >= 0)
  const changed = FIELDS.some(({ name }) => numbers[name] !== policy[name])

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    try {
      await policyApi.update({ ...policy, ...numbers })
      setFieldErrors({})
      toast.success('Đã lưu quy tắc phạt.')
      onSaved()
    } catch (apiError) {
      const error = toApiError(apiError)
      setFieldErrors(error.fieldErrors)
      toast.error(error.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        {FIELDS.map(({ name, label, unit }) => (
          <TextField
            key={name}
            label={label}
            type="number"
            size="small"
            value={values[name]}
            onChange={(e) => setValues((previous) => ({ ...previous, [name]: e.target.value }))}
            error={Boolean(fieldErrors[name])}
            helperText={fieldErrors[name]}
            slotProps={{ htmlInput: { min: 0 }, input: { endAdornment: <InputAdornment position="end">{unit}</InputAdornment> } }}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <p className="min-w-0 flex-1 text-sm text-muted">
          {complete && (
            <>
              Ví dụ: trả trễ {EXAMPLE_DAYS} ngày → phạt <strong className="tabular text-fg">{formatMoney(fineFor(EXAMPLE_DAYS, numbers))}</strong>.{' '}
            </>
          )}
          Chỉ áp dụng cho các lượt trả trễ từ bây giờ; khoản phạt cũ giữ nguyên.
        </p>
        <Button type="submit" variant="contained" startIcon={<Save size={16} />} disabled={!complete || !changed || saving}>
          Lưu
        </Button>
      </div>
    </form>
  )
}

export default function FineRulesCard() {
  const policy = useApiData(policyApi.get)
  return (
    <section className="card p-5 sm:p-6" aria-labelledby="fine-rules-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id="fine-rules-title" className="flex items-center gap-2.5 font-semibold">
          <span className="flex size-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
            <Coins size={16} aria-hidden="true" />
          </span>
          Quy tắc phạt
        </h2>
        <Link to="/admin/policy" className="text-sm font-medium text-accent hover:underline">
          Tất cả chính sách
        </Link>
      </div>
      {policy.error && <p className="text-sm text-muted">{policy.error.message}</p>}
      {!policy.data && !policy.error && <div className="skeleton h-24" aria-hidden="true" />}
      {/* key: the form re-reads the saved values after each save */}
      {policy.data && <RulesForm key={JSON.stringify(policy.data)} policy={policy.data} onSaved={policy.reload} />}
    </section>
  )
}
