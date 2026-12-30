import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import { ArrowRight, ConciergeBell, HandCoins } from 'lucide-react'
import { useState } from 'react'
import { toApiError } from '../../../api/errors'
import { loanApi } from '../../../api/loanApi'
import { toast } from '../../../lib/toast'
import { formatMoney } from '../../../lib/format'
import { addDays, formatDay } from '../format'

function DateBox({ label, day, highlight }) {
  return (
    <div className={`flex-1 rounded-control border p-3 text-center ${highlight ? 'border-accent/40 bg-accent/10' : 'border-line bg-surface-2'}`}>
      <p className="text-xs text-muted">{label}</p>
      <p className={`tabular mt-1 text-lg font-bold ${highlight ? 'text-accent' : ''}`}>{formatDay(day)}</p>
    </div>
  )
}

// shows the new due date (current due date + the loan period, as the backend computes it) before renewing
export function RenewDialog({ loan, limits, onClose, onRenewed }) {
  const [submitting, setSubmitting] = useState(false)
  const newDue = addDays(loan.dueDate, limits.periodDays)

  async function renew() {
    setSubmitting(true)
    try {
      const renewed = await loanApi.renew(loan.id)
      toast.success(`Đã gia hạn. Hạn trả mới: ${formatDay(renewed.dueDate)}.`)
      onRenewed()
    } catch (apiError) {
      toast.error(toApiError(apiError).message)
      setSubmitting(false)
    }
  }

  return (
    <Dialog open onClose={submitting ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Gia hạn “{loan.bookTitle}”?</DialogTitle>
      <DialogContent className="flex flex-col gap-4 text-sm">
        <div className="flex items-center gap-2">
          <DateBox label="Hạn hiện tại" day={loan.dueDate} />
          <ArrowRight size={18} className="shrink-0 text-muted" aria-hidden="true" />
          <DateBox label="Hạn mới" day={newDue} highlight />
        </div>
        <p className="text-muted">
          Thêm {limits.periodDays} ngày. Đây là lần gia hạn thứ {loan.renewCount + 1}/{limits.maxRenewals}.
        </p>
      </DialogContent>
      <DialogActions className="!px-6 !pb-5">
        <Button onClick={onClose} disabled={submitting}>
          Hủy
        </Button>
        <Button variant="contained" onClick={renew} disabled={submitting} startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : null}>
          Gia hạn
        </Button>
      </DialogActions>
    </Dialog>
  )
}

// readers cannot return online: the librarian checks the copy in at the desk. This explains how, and the fine so far.
export function ReturnDialog({ loan, estimatedFine, finesLoaded, onClose }) {
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Trả “{loan.bookTitle}”</DialogTitle>
      <DialogContent className="flex flex-col gap-3 text-sm">
        <div className="flex items-start gap-3 rounded-control bg-surface-2 p-3.5">
          <ConciergeBell size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
          <p>
            Mang sách đến <strong>quầy thủ thư</strong> để trả. Thủ thư sẽ xác nhận trên hệ thống và sách sẽ biến mất khỏi danh sách đang mượn
            của bạn.
          </p>
        </div>
        {estimatedFine?.amountMinor > 0 ? (
          <div className="flex items-start gap-3 rounded-control border border-[#d92d20]/25 bg-[#d92d20]/5 p-3.5">
            <HandCoins size={20} className="mt-0.5 shrink-0 text-[#d92d20] dark:text-[#f97066]" aria-hidden="true" />
            <p>
              Sách đã quá hạn {estimatedFine.overdueDays} ngày. Tiền phạt tạm tính đến hôm nay:{' '}
              <strong className="tabular">{formatMoney(estimatedFine.amountMinor)}</strong>, tăng thêm mỗi ngày trả trễ.
            </p>
          </div>
        ) : loan.overdue ? (
          // no amount to show: nothing to charge as of today (waived, or an estimate of 0 in the grace period), or the fines have not loaded so we cannot say
          <p className="text-muted">Sách đã quá hạn{finesLoaded && ', hiện không ghi thêm phạt'}. Hãy trả sớm tại quầy.</p>
        ) : (
          <p className="text-muted">
            Hạn trả: <strong className="tabular text-fg">{formatDay(loan.dueDate)}</strong>. Trả đúng hạn để không bị tính phạt.
          </p>
        )}
      </DialogContent>
      <DialogActions className="!px-6 !pb-5">
        <Button variant="contained" onClick={onClose}>
          Đã hiểu
        </Button>
      </DialogActions>
    </Dialog>
  )
}
