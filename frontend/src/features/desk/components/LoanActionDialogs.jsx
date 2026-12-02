import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import { useCallback, useState } from 'react'
import { toApiError } from '../../../api/errors'
import { loanApi } from '../../../api/loanApi'
import { useApiData } from '../../../api/useApiData'
import Avatar from '../../../components/Avatar'
import StatusChip from '../../../components/StatusChip'
import BookCover from '../../catalog/components/BookCover'
import { formatDate, formatMoney } from '../../membership/format'
import { addDays, daysBetween, formatDay, isoDay, loanStatus, RETURN_CONDITIONS } from '../loanFormat'

// the book + reader line at the top of every loan dialog; row is a DeskLoanRow
function LoanHeader({ row }) {
  const { loan } = row
  return (
    <div className="flex items-center gap-3 rounded-control border border-line bg-surface-2/60 p-3">
      <BookCover book={{ title: loan.bookTitle, coverUrl: loan.bookCoverUrl }} small className="aspect-[2/3] w-9 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{loan.bookTitle}</p>
        <p className="flex items-center gap-1.5 truncate text-sm text-muted">
          <Avatar name={row.memberName} src={row.memberAvatarUrl} size={18} /> {row.memberName}
        </p>
      </div>
    </div>
  )
}

// runs the action, shows a server refusal inside the dialog instead of closing it
function useSubmit(action, onDone) {
  const [state, setState] = useState({ busy: false, error: null })
  async function submit() {
    setState({ busy: true, error: null })
    try {
      onDone(await action())
    } catch (apiError) {
      setState({ busy: false, error: toApiError(apiError) })
    }
  }
  return { ...state, submit }
}

const CONDITION_HINTS = {
  GOOD: 'Sách về lại kệ, hoặc chuyển cho người đang chờ.',
  DAMAGED: 'Ghi nhận hư hỏng; sách vẫn về lại kệ.',
  LOST: 'Sách bị trừ khỏi kho (tổng số bản giảm 1), không về lại kệ.',
}

// return date is always today; the fine preview is the server's estimate for today, which is what it will charge
export function ReturnLoanDialog({ row, onClose, onDone }) {
  const [condition, setCondition] = useState('GOOD')
  const { busy, error, submit } = useSubmit(() => loanApi.returnLoan(row.loan.id, condition), onDone)
  const [today] = useState(() => isoDay(new Date()))
  const lateDays = Math.max(0, daysBetween(row.loan.dueDate, today))

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Nhận trả sách</DialogTitle>
      <DialogContent className="flex flex-col gap-4">
        <LoanHeader row={row} />
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-muted">Ngày trả</dt>
            <dd className="font-medium">{formatDay(today)} (hôm nay)</dd>
          </div>
          <div>
            <dt className="text-muted">Hạn trả</dt>
            <dd className="font-medium">{formatDay(row.loan.dueDate)}</dd>
          </div>
        </dl>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">Tình trạng sách</legend>
          <RadioGroup row value={condition} onChange={(e) => setCondition(e.target.value)}>
            {Object.entries(RETURN_CONDITIONS).map(([value, { label }]) => (
              <FormControlLabel key={value} value={value} control={<Radio size="small" />} label={label} />
            ))}
          </RadioGroup>
          <p className="text-xs text-muted">{CONDITION_HINTS[condition]}</p>
        </fieldset>
        {row.fineMinor > 0 ? (
          <Alert severity="warning">
            Trễ {lateDays} ngày — phạt <strong>{formatMoney(row.fineMinor)}</strong> sẽ được ghi cho bạn đọc.
          </Alert>
        ) : (
          <Alert severity="success">Trả đúng hạn, không bị phạt.</Alert>
        )}
        {error && <Alert severity="error">{error.message}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Hủy</Button>
        <Button variant="contained" color={condition === 'LOST' ? 'error' : 'primary'} onClick={submit} disabled={busy}>
          Xác nhận trả
        </Button>
      </DialogActions>
    </Dialog>
  )
}

// renewal follows the plan: + loanPeriodDays from the current due date, within maxRenewals
export function RenewLoanDialog({ row, onClose, onDone }) {
  const { loan } = row
  const load = useCallback(() => loanApi.member(loan.userId), [loan.userId])
  const member = useApiData(load)
  const { busy, error, submit } = useSubmit(() => loanApi.renewAtDesk(loan.id), onDone)
  const plan = member.data?.plan
  const used = loan.renewCount >= (plan?.maxRenewals ?? Infinity)

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Gia hạn</DialogTitle>
      <DialogContent className="flex flex-col gap-4">
        <LoanHeader row={row} />
        {!plan && !member.error && <div className="skeleton h-14" aria-hidden="true" />}
        {member.error && <Alert severity="error">{member.error.message}</Alert>}
        {plan && (
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-muted">Hạn hiện tại</dt>
              <dd className="font-medium">{formatDay(loan.dueDate)}</dd>
            </div>
            <div>
              <dt className="text-muted">Hạn mới</dt>
              <dd className="font-semibold text-accent">{formatDay(addDays(loan.dueDate, plan.loanPeriodDays))}</dd>
            </div>
            <div className="col-span-2 text-muted">
              Gia hạn lần {loan.renewCount + 1}/{plan.maxRenewals}, thêm {plan.loanPeriodDays} ngày theo gói {plan.name}.
            </div>
          </dl>
        )}
        {used && <Alert severity="error">Đã dùng hết {plan.maxRenewals} lần gia hạn của gói.</Alert>}
        {loan.renewBlockedByQueue && <Alert severity="error">Có bạn đọc đang chờ cuốn này nên không thể gia hạn.</Alert>}
        {error && <Alert severity="error">{error.message}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Hủy</Button>
        <Button variant="contained" onClick={submit} disabled={!plan || used || loan.renewBlockedByQueue || busy}>
          Gia hạn
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export function LoanDetailDialog({ row, onClose }) {
  const { loan } = row
  const status = loanStatus(loan)
  const items = [
    ['Mã lượt mượn', `#${loan.id}`],
    ['Bạn đọc', `${row.memberName} · ${row.memberEmail}`],
    ['Tác giả', loan.bookAuthor],
    ['Ngày mượn', formatDate(loan.borrowedAt)],
    ['Hạn trả', formatDay(loan.dueDate)],
    ['Ngày trả', loan.returnedAt ? formatDate(loan.returnedAt) : '—'],
    ['Số lần gia hạn', loan.renewCount],
    ['Tiền phạt', row.fineMinor > 0 ? `${formatMoney(row.fineMinor)}${row.fineEstimated ? ' (tạm tính đến hôm nay)' : ''}` : 'Không'],
  ]
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle className="flex items-center justify-between gap-2">
        Chi tiết lượt mượn <StatusChip tone={status.tone}>{status.label}</StatusChip>
      </DialogTitle>
      <DialogContent className="flex flex-col gap-4">
        <LoanHeader row={row} />
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {items.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd className="min-w-0 font-medium break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Đóng</Button>
      </DialogActions>
    </Dialog>
  )
}
