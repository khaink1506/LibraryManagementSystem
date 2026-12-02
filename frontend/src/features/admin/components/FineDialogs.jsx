import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import InputAdornment from '@mui/material/InputAdornment'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import TextField from '@mui/material/TextField'
import { useCallback, useState } from 'react'
import { toApiError } from '../../../api/errors'
import { fineApi } from '../../../api/fineApi'
import { useApiData } from '../../../api/useApiData'
import StatusChip from '../../../components/StatusChip'
import { METHOD_LABELS, fineStatus, formatDateTime, remainingOf } from '../../fines/payment'
import { formatDate, formatMoney } from '../../membership/format'

// reader + book + amounts, at the top of every fine dialog
function FineSummaryBox({ fine }) {
  return (
    <div className="rounded-control border border-line bg-surface-2 p-3.5 text-sm">
      <p className="font-semibold">{fine.userName}</p>
      <p className="text-muted">{fine.userEmail}</p>
      <p className="mt-2">
        {fine.bookTitle} · trễ {fine.overdueDays} ngày
      </p>
      <p className="tabular mt-1 text-muted">
        Phạt {formatMoney(fine.amountMinor)} · đã trả {formatMoney(fine.paidMinor)} · còn lại{' '}
        <strong className="text-fg">{formatMoney(remainingOf(fine))}</strong>
      </p>
    </div>
  )
}

// a partly paid fine keeps what the reader paid; only the remainder is waived
export function WaiveDialog({ fine, onClose, onDone }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      await fineApi.waive(fine.id, reason)
      onDone(`Đã miễn phạt ${formatMoney(remainingOf(fine))} cho ${fine.userName}.`)
    } catch (apiError) {
      const problem = toApiError(apiError)
      setError(problem.fieldErrors.reason ?? problem.message)
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>Miễn phạt {formatMoney(remainingOf(fine))}</DialogTitle>
        <DialogContent className="flex flex-col gap-4">
          <FineSummaryBox fine={fine} />
          {fine.paidMinor > 0 && <p className="text-sm text-muted">Phần bạn đọc đã trả ({formatMoney(fine.paidMinor)}) được giữ nguyên.</p>}
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Lý do miễn phạt" required multiline minRows={2} value={reason} onChange={(event) => setReason(event.target.value)} autoFocus />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Hủy</Button>
          <Button type="submit" variant="contained" disabled={!reason.trim() || busy}>
            Miễn phạt
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

// money received at the desk; any amount up to what is still owed (the server checks it again)
export function RecordPaymentDialog({ fine, onClose, onDone }) {
  const remaining = remainingOf(fine)
  const [amount, setAmount] = useState(String(remaining))
  const [method, setMethod] = useState('CASH')
  const [note, setNote] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const value = Number(amount)
  const valid = Number.isInteger(value) && value > 0 && value <= remaining
  const left = valid ? remaining - value : remaining

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await fineApi.recordPayment(fine.id, { amountMinor: value, method, note })
      onDone(`Đã ghi nhận ${formatMoney(value)} từ ${fine.userName}${left > 0 ? `, còn nợ ${formatMoney(left)}` : ', đã trả đủ'}.`)
    } catch (apiError) {
      setError(toApiError(apiError))
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>Ghi nhận thanh toán</DialogTitle>
        <DialogContent className="flex flex-col gap-4">
          <FineSummaryBox fine={fine} />
          <div className="flex flex-wrap items-start gap-2">
            <TextField
              label="Số tiền nhận"
              type="number"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              error={amount !== '' && !valid}
              helperText={amount !== '' && !valid ? `Từ 1đ đến ${formatMoney(remaining)}` : `Còn lại sau khi trả: ${formatMoney(left)}`}
              className="min-w-0 flex-1"
              slotProps={{ htmlInput: { min: 1, max: remaining, step: 1000 }, input: { endAdornment: <InputAdornment position="end">đ</InputAdornment> } }}
            />
            <Button sx={{ mt: 1 }} onClick={() => setAmount(String(remaining))}>
              Toàn bộ
            </Button>
          </div>
          <fieldset>
            <legend className="mb-1 text-sm font-medium">Phương thức</legend>
            <RadioGroup row value={method} onChange={(e) => setMethod(e.target.value)}>
              <FormControlLabel value="CASH" control={<Radio size="small" />} label="Tiền mặt" />
              <FormControlLabel value="TRANSFER" control={<Radio size="small" />} label="Chuyển khoản" />
            </RadioGroup>
          </fieldset>
          <TextField
            label="Ghi chú"
            multiline
            minRows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={method === 'TRANSFER' ? 'VD: mã giao dịch ngân hàng' : ''}
            error={Boolean(error?.fieldErrors.note)}
            helperText={error?.fieldErrors.note ?? `${note.length}/500`}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
          {error && !error.fieldErrors.note && <Alert severity="error">{error.message}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Hủy</Button>
          <Button type="submit" variant="contained" disabled={!valid || busy}>
            Ghi nhận {valid ? formatMoney(value) : ''}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export function FineDetailDialog({ fineId, onClose }) {
  const load = useCallback(() => fineApi.detail(fineId), [fineId])
  const { data, error } = useApiData(load)
  const fine = data?.fine
  const status = fine && fineStatus(fine)

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle className="flex items-center justify-between gap-2">
        Chi tiết khoản phạt {status && <StatusChip tone={status.tone}>{status.label}</StatusChip>}
      </DialogTitle>
      <DialogContent className="flex flex-col gap-4">
        {error && <Alert severity="error">{error.message}</Alert>}
        {!data && !error && <div className="skeleton h-40" aria-hidden="true" />}
        {fine && (
          <>
            <FineSummaryBox fine={fine} />
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              <dt className="text-muted">Lý do</dt>
              <dd>
                Trả trễ {fine.overdueDays} ngày × {formatMoney(fine.ratePerDayMinor)}/ngày
              </dd>
              <dt className="text-muted">Ngày ghi nhận</dt>
              <dd>{formatDate(fine.createdAt)}</dd>
              {fine.status === 'WAIVED' && (
                <>
                  <dt className="text-muted">Miễn phạt</dt>
                  <dd>
                    {formatDate(fine.waivedAt)} — {fine.waiveReason}
                  </dd>
                </>
              )}
            </dl>
            <section>
              <h3 className="mb-2 text-sm font-semibold">Các lần thanh toán</h3>
              {data.payments.length === 0 ? (
                <p className="text-sm text-muted">Chưa có lần thanh toán nào.</p>
              ) : (
                <ul className="divide-y divide-line rounded-control border border-line">
                  {data.payments.map((payment) => (
                    <li key={payment.code} className="flex flex-wrap items-start gap-x-3 gap-y-0.5 p-3 text-sm">
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{METHOD_LABELS[payment.method]}</span>
                        <span className="block text-xs text-muted">
                          {formatDateTime(payment.createdAt)} · {payment.code}
                          {payment.recordedBy ? ` · ghi nhận bởi ${payment.recordedBy}` : ' · bạn đọc tự trả online'}
                        </span>
                        {payment.note && <span className="mt-1 block text-xs">“{payment.note}”</span>}
                      </span>
                      <span className="tabular font-semibold">{formatMoney(payment.amountMinor)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Đóng</Button>
      </DialogActions>
    </Dialog>
  )
}
