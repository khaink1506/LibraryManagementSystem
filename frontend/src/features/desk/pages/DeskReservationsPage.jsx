import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import Pagination from '@mui/material/Pagination'
import TextField from '@mui/material/TextField'
import { CalendarClock } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router'
import { toApiError } from '../../../api/errors'
import { loanApi } from '../../../api/loanApi'
import { reservationApi } from '../../../api/reservationApi'
import { useApiData } from '../../../api/useApiData'
import PageHeader from '../../../components/PageHeader'
import SearchField from '../../../components/SearchField'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { toast } from '../../../lib/toast'
import ReservationGroup from '../components/ReservationGroup'
import { formatDay } from '../loanFormat'

const STATUSES = [
  { value: 'OPEN', label: 'Đang mở (chờ + sẵn sàng)' },
  { value: 'WAITING', label: 'Đang chờ' },
  { value: 'READY', label: 'Sẵn sàng nhận' },
  { value: 'EXPIRED', label: 'Quá hạn nhận' },
  { value: 'CANCELLED', label: 'Đã hủy' },
  { value: 'FULFILLED', label: 'Đã nhận sách' },
  { value: 'ALL', label: 'Tất cả' },
]

// "Hủy" and "Cho mượn" change what the reader gets, so they are confirmed; moves and reminders are not
function ConfirmDialog({ confirm, onClose, onDone }) {
  const [state, setState] = useState({ busy: false, error: null })
  const { kind, entry, group } = confirm
  const lend = kind === 'lend'

  async function submit() {
    setState({ busy: true, error: null })
    try {
      if (lend) {
        const loan = await loanApi.checkout(entry.userId, group.bookId)
        onDone(`Đã cho ${entry.memberName} mượn "${group.title}", hạn trả ${formatDay(loan.dueDate)}.`)
      } else {
        await reservationApi.cancelAtDesk(entry.id)
        onDone(`Đã hủy lượt đặt của ${entry.memberName}.`)
      }
    } catch (apiError) {
      setState({ busy: false, error: toApiError(apiError) })
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{lend ? 'Cho mượn sách đang giữ' : 'Hủy lượt đặt?'}</DialogTitle>
      <DialogContent className="flex flex-col gap-3">
        <p className="text-sm">
          {lend ? 'Giao' : 'Hủy lượt đặt'} <strong>"{group.title}"</strong> {lend ? 'cho' : 'của'} <strong>{entry.memberName}</strong>.
        </p>
        {lend && <p className="text-sm text-muted">Lượt đặt chuyển thành lượt mượn; hạn trả tính theo gói của bạn đọc.</p>}
        {!lend && entry.status === 'READY' && <Alert severity="info">Bản sách đang giữ sẽ chuyển cho người kế tiếp trong hàng chờ, hoặc về lại kệ.</Alert>}
        {state.error && <Alert severity="error">{state.error.message}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Đóng</Button>
        <Button variant="contained" color={lend ? 'primary' : 'error'} onClick={submit} disabled={state.busy}>
          {lend ? 'Cho mượn' : 'Hủy lượt đặt'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default function DeskReservationsPage() {
  const [params, setParams] = useSearchParams()
  const query = params.toString()
  const status = params.get('status') ?? 'OPEN'
  const [searchText, setSearchText] = useState(params.get('q') ?? '')
  const load = useCallback(() => {
    const p = new URLSearchParams(query)
    return reservationApi.desk({ status: p.get('status') ?? 'OPEN', q: p.get('q') || undefined, page: p.get('page') ?? 0 })
  }, [query])
  const groups = useApiData(load)
  const [expanded, setExpanded] = useState(() => new Set())
  const [busyId, setBusyId] = useState(null)
  const [confirm, setConfirm] = useState(null) // { kind: 'cancel' | 'lend', entry, group }
  // "reminded in the last 24 h" is judged against the time the page opened, which is close enough for a button state
  const [now] = useState(Date.now)

  function updateFilters(changes) {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  function toggle(bookId) {
    setExpanded((previous) => {
      const next = new Set(previous)
      if (!next.delete(bookId)) next.add(bookId)
      return next
    })
  }

  async function quick(entry, action, message) {
    setBusyId(entry.id)
    try {
      await action()
      if (message) toast.success(message)
      await groups.reload()
    } catch (apiError) {
      toast.error(toApiError(apiError).message)
    } finally {
      setBusyId(null)
    }
  }

  function onAction(group, kind, entry) {
    if (kind === 'up' || kind === 'down') quick(entry, () => reservationApi.move(entry.id, kind.toUpperCase()))
    else if (kind === 'remind') quick(entry, () => reservationApi.remind(entry.id), `Đã nhắc ${entry.memberName} đến nhận sách.`)
    else setConfirm({ kind, entry, group })
  }

  const content = groups.data?.content ?? []
  const allExpanded = content.length > 0 && content.every((g) => expanded.has(g.bookId))

  return (
    <div>
      <PageHeader title="Đặt trước" description="Hàng chờ của từng cuốn sách: đổi thứ tự, nhắc nhận, cho mượn sách đang giữ." />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-80">
          <SearchField value={searchText} onChange={setSearchText} onSubmit={() => updateFilters({ q: searchText.trim() })} placeholder="Tên sách hoặc tác giả" />
        </div>
        <TextField select size="small" label="Trạng thái" className="min-w-56" value={status} onChange={(e) => updateFilters({ status: e.target.value === 'OPEN' ? '' : e.target.value })}>
          {STATUSES.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
        {content.length > 0 && (
          <Button className="sm:ml-auto" onClick={() => setExpanded(allExpanded ? new Set() : new Set(content.map((g) => g.bookId)))}>
            {allExpanded ? 'Thu gọn tất cả' : 'Mở tất cả'}
          </Button>
        )}
      </div>

      {groups.loading && !groups.data && (
        <div className="flex flex-col gap-3" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-18" />
          ))}
        </div>
      )}
      {groups.error && <ErrorState message={groups.error.message} onRetry={groups.reload} />}
      {groups.data &&
        (content.length === 0 ? (
          <EmptyState icon={CalendarClock} title="Không có lượt đặt nào" message={params.get('q') ? 'Thử tìm với tên khác.' : 'Chưa có sách nào được đặt ở trạng thái này.'} />
        ) : (
          <ul className="flex flex-col gap-3">
            {content.map((group) => (
              <ReservationGroup
                key={group.bookId}
                group={group}
                expanded={expanded.has(group.bookId)}
                onToggle={() => toggle(group.bookId)}
                onAction={(kind, entry) => onAction(group, kind, entry)}
                busyId={busyId}
                now={now}
              />
            ))}
          </ul>
        ))}

      {groups.data?.totalPages > 1 && (
        <div className="mt-6 flex justify-center">
          <Pagination shape="rounded" count={groups.data.totalPages} page={groups.data.page + 1} onChange={(_, next) => updateFilters({ page: String(next - 1) })} />
        </div>
      )}

      {confirm && (
        <ConfirmDialog
          confirm={confirm}
          onClose={() => setConfirm(null)}
          onDone={(message) => {
            setConfirm(null)
            toast.success(message)
            groups.reload()
          }}
        />
      )}
    </div>
  )
}
