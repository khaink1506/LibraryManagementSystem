import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import { motion } from 'motion/react'
import { CircleCheck, CircleX, CreditCard, FlaskConical, Landmark, Lock, Smartphone } from 'lucide-react'
import { useState } from 'react'
import { formatMoney } from '../membership/format'
import { METHOD_LABELS } from './methods'

// The simulated payment gateway UI shared by fine payments and plan purchases. Only the last 4 card digits ever
// leave CheckoutStep; the backend (MockGateway) declines cards ending in 0002.

const METHODS = [
  { value: 'CARD', label: 'Thẻ', icon: CreditCard },
  { value: 'EWALLET', label: 'Ví điện tử', icon: Smartphone },
  { value: 'BANK', label: 'Ngân hàng', icon: Landmark },
]
const BANKS = ['Ngân hàng thử nghiệm A', 'Ngân hàng thử nghiệm B', 'Ngân hàng thử nghiệm C']

const digits = (value) => value.replace(/\D/g, '')

// MM/YY in the future
function expiryValid(value) {
  const match = /^(\d{2})\/(\d{2})$/.exec(value)
  if (!match) return false
  const month = Number(match[1])
  if (month < 1 || month > 12) return false
  const lastDay = new Date(2000 + Number(match[2]), month, 0, 23, 59)
  return lastDay >= new Date()
}

// the simulated gateway form; onResult({ method, cardLast4 }) is awaited while the button spins
export function CheckoutStep({ amount, onBack, onResult }) {
  const [method, setMethod] = useState('CARD')
  const [card, setCard] = useState({ number: '', expiry: '', cvv: '', name: '' })
  const [phone, setPhone] = useState('')
  const [bank, setBank] = useState(BANKS[0])
  const [touched, setTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const cardErrors = {
    number: digits(card.number).length !== 16 ? 'Số thẻ gồm 16 chữ số' : null,
    expiry: !expiryValid(card.expiry) ? 'Hạn thẻ dạng MM/YY, chưa hết hạn' : null,
    cvv: !/^\d{3}$/.test(card.cvv) ? 'CVV gồm 3 chữ số' : null,
    name: !card.name.trim() ? 'Nhập tên in trên thẻ' : null,
  }
  const phoneError = !/^0\d{9}$/.test(digits(phone)) ? 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0' : null
  const valid = method === 'CARD' ? Object.values(cardErrors).every((e) => !e) : method === 'EWALLET' ? !phoneError : true
  const show = (message) => (touched ? message : null)

  async function submit(event) {
    event.preventDefault()
    setTouched(true)
    if (!valid) return
    setSubmitting(true)
    await onResult({ method, cardLast4: method === 'CARD' ? digits(card.number).slice(-4) : null })
    setSubmitting(false)
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="accent-gradient px-6 pt-5 pb-6 text-white">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-sm font-semibold">
            <Lock size={15} aria-hidden="true" /> Cổng thanh toán
          </span>
          <span className="flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">
            <FlaskConical size={12} aria-hidden="true" /> Môi trường thử nghiệm
          </span>
        </div>
        <p className="mt-4 text-sm text-white/80">Số tiền thanh toán</p>
        <p className="tabular text-[30px] leading-tight font-extrabold">{formatMoney(amount)}</p>
      </div>

      <div className="flex border-b border-line" role="tablist" aria-label="Phương thức thanh toán">
        {METHODS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={method === value}
            onClick={() => setMethod(value)}
            className={`flex flex-1 items-center justify-center gap-2 border-b-2 py-3 text-sm font-medium transition-colors ${
              method === value ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-fg'
            }`}
          >
            <Icon size={16} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-4 px-6 py-5" role="tabpanel">
        {method === 'CARD' && (
          <>
            <TextField
              label="Số thẻ"
              value={card.number}
              onChange={(e) => setCard({ ...card, number: digits(e.target.value).slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ') })}
              error={Boolean(show(cardErrors.number))}
              helperText={show(cardErrors.number)}
              autoComplete="off"
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            />
            <div className="grid grid-cols-2 gap-3">
              <TextField
                label="Hạn (MM/YY)"
                value={card.expiry}
                onChange={(e) => {
                  const d = digits(e.target.value).slice(0, 4)
                  setCard({ ...card, expiry: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d })
                }}
                error={Boolean(show(cardErrors.expiry))}
                helperText={show(cardErrors.expiry)}
                autoComplete="off"
                slotProps={{ htmlInput: { inputMode: 'numeric' } }}
              />
              <TextField
                label="CVV"
                type="password"
                value={card.cvv}
                onChange={(e) => setCard({ ...card, cvv: digits(e.target.value).slice(0, 3) })}
                error={Boolean(show(cardErrors.cvv))}
                helperText={show(cardErrors.cvv)}
                autoComplete="off"
                slotProps={{ htmlInput: { inputMode: 'numeric' } }}
              />
            </div>
            <TextField
              label="Tên in trên thẻ"
              value={card.name}
              onChange={(e) => setCard({ ...card, name: e.target.value.toUpperCase() })}
              error={Boolean(show(cardErrors.name))}
              helperText={show(cardErrors.name)}
              autoComplete="off"
            />
            <Alert severity="info" icon={<FlaskConical size={18} />} className="!text-xs">
              Thẻ thử: <span className="tabular font-semibold">4242 4242 4242 4242</span> (thành công),{' '}
              <span className="tabular font-semibold">4000 0000 0000 0002</span> (bị từ chối). Hạn và CVV bất kỳ hợp lệ.
            </Alert>
          </>
        )}
        {method === 'EWALLET' && (
          <TextField
            label="Số điện thoại ví"
            value={phone}
            onChange={(e) => setPhone(digits(e.target.value).slice(0, 10))}
            error={Boolean(show(phoneError))}
            helperText={show(phoneError) ?? 'Giả lập: ví luôn xác nhận thành công.'}
            slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          />
        )}
        {method === 'BANK' && (
          <TextField select label="Ngân hàng" value={bank} onChange={(e) => setBank(e.target.value)} helperText="Giả lập: chuyển khoản luôn thành công.">
            {BANKS.map((name) => (
              <MenuItem key={name} value={name}>
                {name}
              </MenuItem>
            ))}
          </TextField>
        )}
      </div>

      <div className="flex justify-between gap-2 border-t border-line px-6 py-4">
        <Button onClick={onBack} disabled={submitting}>
          Quay lại
        </Button>
        <Button type="submit" variant="contained" disabled={submitting} startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <Lock size={16} />}>
          {submitting ? 'Đang xử lý...' : `Thanh toán ${formatMoney(amount)}`}
        </Button>
      </div>
    </form>
  )
}

// success or failure of a recorded attempt; successMessage / successActions come from the caller (fines, plans)
export function ResultStep({ payment, successMessage, successActions, onRetry, onClose }) {
  const ok = payment.status === 'SUCCEEDED'
  const Icon = ok ? CircleCheck : CircleX
  return (
    <div className="flex flex-col items-center px-6 pt-10 pb-6 text-center">
      <motion.span
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 18 }}
        className={`flex size-20 items-center justify-center rounded-full ${ok ? 'bg-[#079455]/10 text-[#079455] dark:text-[#47cd89]' : 'bg-[#d92d20]/10 text-[#d92d20] dark:text-[#f97066]'}`}
      >
        <Icon size={44} strokeWidth={1.75} aria-hidden="true" />
      </motion.span>
      <h2 className="mt-5 text-xl font-bold">{ok ? 'Thanh toán thành công' : 'Thanh toán thất bại'}</h2>
      <p className="mt-1.5 text-sm text-muted">
        {ok ? successMessage : 'Ngân hàng từ chối giao dịch. Bạn chưa bị trừ tiền, hãy thử lại hoặc dùng phương thức khác.'}
      </p>
      <dl className="mt-6 w-full rounded-control bg-surface-2 p-4 text-left text-sm">
        {[
          ['Mã giao dịch', payment.code],
          ['Số tiền', formatMoney(payment.amountMinor)],
          ['Phương thức', `${METHOD_LABELS[payment.method]}${payment.cardLast4 ? ` •••• ${payment.cardLast4}` : ''}`],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-1">
            <dt className="text-muted">{label}</dt>
            <dd className="tabular font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row-reverse">
        {ok ? (
          successActions
        ) : (
          <>
            <Button variant="contained" fullWidth onClick={onRetry}>
              Thử lại
            </Button>
            <Button variant="outlined" fullWidth onClick={onClose}>
              Hủy
            </Button>
          </>
        )}
      </div>
    </div>
  )
}

