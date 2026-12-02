import Button from '@mui/material/Button'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import { Ban, CalendarClock, Coins, Save } from 'lucide-react'
import { useState } from 'react'
import { toApiError } from '../../../api/errors'
import { policyApi } from '../../../api/policyApi'
import { useApiData } from '../../../api/useApiData'
import PageHeader from '../../../components/PageHeader'
import { ErrorState } from '../../../components/StatusStates'
import { toast } from '../../../lib/toast'

const GROUPS = [
  {
    title: 'Giữ sách',
    icon: CalendarClock,
    fields: [
      { name: 'holdPeriodDays', label: 'Số ngày giữ sách cho bạn đọc', unit: 'ngày', helper: 'Quá hạn này mà chưa đến nhận, sách chuyển cho người kế tiếp (1–30 ngày)' },
    ],
  },
  {
    title: 'Phạt trả trễ',
    icon: Coins,
    fields: [
      { name: 'finePerDayMinor', label: 'Tiền phạt mỗi ngày trễ', unit: 'đ', helper: 'Áp dụng cho các lượt trả trễ từ bây giờ' },
      { name: 'fineGraceDays', label: 'Số ngày ân hạn', unit: 'ngày', helper: 'Trễ trong số ngày này thì không bị phạt' },
      { name: 'fineCapMinor', label: 'Mức phạt tối đa mỗi lượt mượn', unit: 'đ', helper: '' },
    ],
  },
  {
    title: 'Chặn mượn',
    icon: Ban,
    fields: [
      { name: 'borrowBlockThresholdMinor', label: 'Ngưỡng chặn mượn', unit: 'đ', helper: 'Tổng phạt chưa xử lý vượt mức này thì không được mượn/đặt sách' },
    ],
  },
]
const FIELDS = GROUPS.flatMap((group) => group.fields)

function PolicyForm({ policy }) {
  const [values, setValues] = useState(() => Object.fromEntries(FIELDS.map(({ name }) => [name, String(policy[name])])))
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    try {
      await policyApi.update(Object.fromEntries(Object.entries(values).map(([name, value]) => [name, value === '' ? null : Number(value)])))
      setFieldErrors({})
      toast.success('Đã lưu cài đặt.')
    } catch (apiError) {
      const error = toApiError(apiError)
      setFieldErrors(error.fieldErrors)
      toast.error(error.message)
    }
    setSaving(false)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
      {GROUPS.map(({ title, icon: Icon, fields }) => (
        <section key={title} className="card p-6">
          <h2 className="flex items-center gap-2.5 font-semibold">
            <span className="flex size-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
              <Icon size={16} aria-hidden="true" />
            </span>
            {title}
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {fields.map(({ name, label, unit, helper }) => (
              <TextField
                key={name}
                label={label}
                type="number"
                value={values[name]}
                onChange={(event) => setValues((previous) => ({ ...previous, [name]: event.target.value }))}
                error={Boolean(fieldErrors[name])}
                helperText={fieldErrors[name] ?? helper}
                slotProps={{
                  htmlInput: { min: 0 },
                  input: { endAdornment: <InputAdornment position="end">{unit}</InputAdornment> },
                }}
              />
            ))}
          </div>
        </section>
      ))}
      <div className="flex justify-end">
        <Button type="submit" variant="contained" size="large" disabled={saving} startIcon={<Save size={18} />}>
          {saving ? 'Đang lưu...' : 'Lưu cài đặt'}
        </Button>
      </div>
    </form>
  )
}

export default function AdminPolicyPage() {
  const { data, error, loading, reload } = useApiData(policyApi.get)

  return (
    <div className="max-w-3xl">
      <PageHeader title="Cài đặt thư viện" description="Quy tắc giữ sách, phạt trả trễ và chặn mượn áp dụng cho mọi bạn đọc." />
      {loading && (
        <div className="flex flex-col gap-5" aria-hidden="true">
          <div className="skeleton h-36" />
          <div className="skeleton h-52" />
        </div>
      )}
      {error && <ErrorState message={error.message} onRetry={reload} />}
      {/* form is mounted once the data exists, so its initial state is the stored value */}
      {data && <PolicyForm policy={data} />}
    </div>
  )
}
