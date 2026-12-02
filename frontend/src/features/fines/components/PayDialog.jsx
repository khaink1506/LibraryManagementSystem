import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import FormControlLabel from '@mui/material/FormControlLabel'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import TextField from '@mui/material/TextField'
import { X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { toApiError } from '../../../api/errors'
import { fineApi } from '../../../api/fineApi'
import { toast } from '../../../lib/toast'
import { formatMoney } from '../../membership/format'
import { CheckoutStep, ResultStep } from '../../payments/MockCheckout'
import { MIN_PAYMENT, remainingOf } from '../payment'


function Header({ title, onClose, disabled }) {
  return (
    <div className="flex items-center justify-between border-b border-line px-6 py-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      <button type="button" onClick={onClose} disabled={disabled} className="rounded-control p-1.5 text-muted hover:text-fg" aria-label="Đóng">
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  )
}

// step 1: which fines, full or partial amount
function AmountStep({ fines, onClose, onNext }) {
  const total = fines.reduce((sum, fine) => sum + remainingOf(fine), 0)
  const min = Math.min(MIN_PAYMENT, total)
  const [mode, setMode] = useState('full')
  const [text, setText] = useState('')
  const partial = Number(text.replace(/\D/g, ''))
  const amount = mode === 'full' ? total : partial
  const error = mode === 'partial' && text !== '' && (partial < min || partial > total) ? `Nhập từ ${formatMoney(min)} đến ${formatMoney(total)}` : null
  const valid = mode === 'full' || (text !== '' && !error)

  return (
    <>
      <Header title={fines.length > 1 ? `Thanh toán ${fines.length} khoản phạt` : 'Thanh toán khoản phạt'} onClose={onClose} />
      <div className="flex flex-col gap-5 px-6 py-5">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="pb-2 font-medium">Sách</th>
              <th className="pb-2 text-right font-medium">Còn nợ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {fines.map((fine) => (
              <tr key={fine.id}>
                <td className="py-2 pr-3">
                  <span className="line-clamp-1 font-medium">{fine.bookTitle}</span>
                  <span className="text-xs text-muted">
                    Trả trễ {fine.overdueDays} ngày{fine.paidMinor > 0 && ` · đã trả ${formatMoney(fine.paidMinor)}`}
                  </span>
                </td>
                <td className="tabular py-2 text-right font-semibold">{formatMoney(remainingOf(fine))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <RadioGroup value={mode} onChange={(event) => setMode(event.target.value)} aria-label="Số tiền thanh toán">
          <FormControlLabel value="full" control={<Radio size="small" />} label={`Trả toàn bộ ${formatMoney(total)}`} />
          <FormControlLabel value="partial" control={<Radio size="small" />} label="Trả một phần" disabled={total <= min} />
        </RadioGroup>
        {mode === 'partial' && (
          <TextField
            label="Số tiền (đ)"
            value={text ? partial.toLocaleString('vi-VN') : ''}
            onChange={(event) => setText(event.target.value)}
            error={Boolean(error)}
            helperText={error ?? `Từ ${formatMoney(min)} đến ${formatMoney(total)}. Tiền được trừ vào khoản phạt cũ nhất trước.`}
            slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            autoFocus
          />
        )}

        <div className="rounded-control bg-surface-2 p-4 text-sm">
          <p className="flex justify-between">
            <span className="text-muted">Thanh toán lần này</span>
            <span className="tabular font-bold">{formatMoney(valid ? amount : 0)}</span>
          </p>
          <p className="mt-1 flex justify-between">
            <span className="text-muted">Còn nợ sau thanh toán</span>
            <span className="tabular">{formatMoney(valid ? total - amount : total)}</span>
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
        <Button onClick={onClose}>Hủy</Button>
        <Button variant="contained" disabled={!valid} onClick={() => onNext(amount)}>
          Tiến hành thanh toán
        </Button>
      </div>
    </>
  )
}

// fines: the fines to pay (each with something still owed). onPaid: reload the page after any recorded attempt.
export default function PayDialog({ fines, onClose, onPaid }) {
  const [step, setStep] = useState({ name: 'amount' })

  async function charge(amount, details) {
    try {
      const payment = await fineApi.pay({ fineIds: fines.map((fine) => fine.id), amountMinor: amount, ...details })
      setStep({ name: 'result', amount, payment })
      onPaid()
    } catch (apiError) {
      // rejected before reaching the gateway (amount changed meanwhile, nothing owed...): nothing was recorded
      toast.error(toApiError(apiError).message)
    }
  }

  const busy = step.name === 'checkout'
  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth="xs" fullWidth slotProps={{ paper: { className: '!overflow-hidden' } }}>
      {step.name === 'amount' && <AmountStep fines={fines} onClose={onClose} onNext={(amount) => setStep({ name: 'checkout', amount })} />}
      {step.name === 'checkout' && (
        <CheckoutStep amount={step.amount} onBack={() => setStep({ name: 'amount' })} onResult={(details) => charge(step.amount, details)} />
      )}
      {step.name === 'result' && (
        <ResultStep
          payment={step.payment}
          successMessage="Khoản phạt đã được cập nhật."
          successActions={
            <>
              <Button component={Link} to={`/me/fines/receipts/${step.payment.code}`} target="_blank" variant="contained" fullWidth>
                Tải biên lai
              </Button>
              <Button variant="outlined" fullWidth onClick={onClose}>
                Về trang phạt
              </Button>
            </>
          }
          onRetry={() => setStep({ name: 'checkout', amount: step.amount })}
          onClose={onClose}
        />
      )}
    </Dialog>
  )
}
