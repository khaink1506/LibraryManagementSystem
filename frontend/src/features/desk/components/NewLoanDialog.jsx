import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import { CalendarCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { bookApi } from '../../../api/bookApi'
import { toApiError } from '../../../api/errors'
import { loanApi } from '../../../api/loanApi'
import Avatar from '../../../components/Avatar'
import StatusChip from '../../../components/StatusChip'
import BookCover from '../../catalog/components/BookCover'
import { formatMoney } from '../../membership/format'
import { addDays, formatDay, isoDay } from '../loanFormat'

const searchMembers = (q) => loanApi.searchMembers({ q, size: 8 }).then((page) => page.content)
const searchBooks = (q) => bookApi.search({ q, size: 8 }).then((page) => page.content)

// options for an autocomplete, fetched 300 ms after the user stops typing; a slower older answer never wins
function useSearchOptions(search, text) {
  const [state, setState] = useState({ options: [], loading: false })
  useEffect(() => {
    let current = true
    const timer = setTimeout(() => {
      setState((previous) => ({ ...previous, loading: true }))
      search(text.trim()).then(
        (options) => current && setState({ options, loading: false }),
        () => current && setState({ options: [], loading: false }),
      )
    }, 300)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [search, text])
  return state
}

// the server re-checks every rule on submit; the warnings here only explain up front why it would refuse
export default function NewLoanDialog({ onClose, onCreated }) {
  const [memberText, setMemberText] = useState('')
  const [bookText, setBookText] = useState('')
  const [member, setMember] = useState(null)
  const [summary, setSummary] = useState(null) // MemberSummary of the chosen member
  const [book, setBook] = useState(null)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [today] = useState(() => isoDay(new Date()))
  const members = useSearchOptions(searchMembers, memberText)
  const books = useSearchOptions(searchBooks, bookText)

  async function chooseMember(user) {
    setMember(user)
    setSummary(null)
    setError(null)
    if (!user) return
    try {
      setSummary(await loanApi.member(user.id))
    } catch (apiError) {
      setError(toApiError(apiError))
    }
  }

  async function submit() {
    setSubmitting(true)
    setError(null)
    try {
      const loan = await loanApi.checkout(member.id, book.id)
      onCreated(loan)
    } catch (apiError) {
      setError(toApiError(apiError))
      setSubmitting(false)
    }
  }

  const plan = summary?.plan
  const activeCount = summary?.activeLoans.length ?? 0
  const atLimit = plan && activeCount >= plan.maxActiveLoans
  const hasOverdue = summary?.activeLoans.some((loan) => loan.overdue)
  const blockedByFines = summary?.fines.blocked
  const unpaid = summary?.fines.unpaidTotalMinor ?? 0
  const borrowingIds = new Set(summary?.activeLoans.map((loan) => loan.bookId))
  // a copy held for this reader can be lent even when the shelf is empty
  const heldIds = new Set(summary?.openReservations.filter((r) => r.status === 'READY').map((r) => r.bookId))
  const blocked = atLimit || hasOverdue || blockedByFines
  const dueDate = plan ? addDays(today, plan.loanPeriodDays) : null

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Cho mượn sách</DialogTitle>
      <DialogContent className="flex flex-col gap-4 pt-2">
        <Autocomplete
          value={member}
          onChange={(_, user) => chooseMember(user)}
          inputValue={memberText}
          onInputChange={(_, text) => setMemberText(text)}
          options={members.options}
          loading={members.loading}
          filterOptions={(options) => options} // the server already filtered
          getOptionLabel={(user) => user.fullName}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          noOptionsText="Không tìm thấy bạn đọc"
          loadingText="Đang tìm..."
          renderOption={({ key, ...props }, user) => (
            <li key={key} {...props}>
              <span className="flex min-w-0 items-center gap-3">
                <Avatar name={user.fullName} src={user.avatarUrl} size={28} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{user.fullName}</span>
                  <span className="block truncate text-xs text-muted">{user.email}</span>
                </span>
              </span>
            </li>
          )}
          renderInput={(params) => <TextField {...params} label="Bạn đọc" placeholder="Tên hoặc email" autoFocus sx={{ mt: 1 }} />}
        />

        {member && !summary && !error && <div className="skeleton h-16" aria-hidden="true" />}
        {summary && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-control border border-line bg-surface-2/60 p-3 text-sm">
            <StatusChip tone="sky">Gói {plan.name}</StatusChip>
            <span>
              Đang mượn{' '}
              <strong className={`tabular ${atLimit ? 'text-[#d92d20] dark:text-[#f97066]' : ''}`}>
                {activeCount}/{plan.maxActiveLoans}
              </strong>
            </span>
            <span>
              Nợ phạt <strong className="tabular">{formatMoney(unpaid)}</strong>
            </span>
          </div>
        )}
        {atLimit && <Alert severity="error">Bạn đọc đã mượn đủ {plan.maxActiveLoans} cuốn theo gói {plan.name}. Cần trả bớt trước khi mượn thêm.</Alert>}
        {hasOverdue && <Alert severity="error">Bạn đọc đang có sách quá hạn, phải trả trước khi mượn tiếp.</Alert>}
        {blockedByFines && (
          <Alert severity="error">
            Nợ phạt {formatMoney(unpaid)} vượt ngưỡng {formatMoney(summary.fines.blockThresholdMinor)}, bạn đọc bị tạm khóa mượn sách.
          </Alert>
        )}
        {summary && !blockedByFines && unpaid > 0 && <Alert severity="warning">Bạn đọc còn {formatMoney(unpaid)} tiền phạt chưa thanh toán.</Alert>}

        <Autocomplete
          value={book}
          onChange={(_, value) => setBook(value)}
          inputValue={bookText}
          onInputChange={(_, text) => setBookText(text)}
          options={books.options}
          loading={books.loading}
          filterOptions={(options) => options}
          getOptionLabel={(option) => option.title}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          getOptionDisabled={(option) => borrowingIds.has(option.id) || (option.availableCopies === 0 && !heldIds.has(option.id))}
          noOptionsText="Không tìm thấy sách"
          loadingText="Đang tìm..."
          disabled={!summary || blocked}
          renderOption={({ key, ...props }, option) => (
            <li key={key} {...props}>
              <span className="flex w-full min-w-0 items-center gap-3">
                <BookCover book={option} small className="aspect-[2/3] w-7 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{option.title}</span>
                  <span className="block truncate text-xs text-muted">{option.author}</span>
                </span>
                {borrowingIds.has(option.id) ? (
                  <StatusChip tone="neutral">Đang mượn</StatusChip>
                ) : heldIds.has(option.id) ? (
                  <StatusChip tone="green">Đang giữ cho bạn đọc</StatusChip>
                ) : (
                  <StatusChip tone={option.availableCopies > 0 ? 'green' : 'red'}>Còn {option.availableCopies} cuốn</StatusChip>
                )}
              </span>
            </li>
          )}
          renderInput={(params) => <TextField {...params} label="Sách" placeholder="Tên sách, tác giả hoặc ISBN" />}
        />

        {dueDate && !blocked && (
          <p className="flex items-center gap-2 text-sm">
            <CalendarCheck size={16} className="text-accent" aria-hidden="true" />
            Hạn trả: <strong>{formatDay(dueDate)}</strong>
            <span className="text-muted">({plan.loanPeriodDays} ngày theo gói {plan.name})</span>
          </p>
        )}
        {error && <Alert severity="error">{error.message}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Hủy</Button>
        <Button variant="contained" onClick={submit} disabled={!member || !book || !summary || blocked || submitting}>
          Cho mượn
        </Button>
      </DialogActions>
    </Dialog>
  )
}
