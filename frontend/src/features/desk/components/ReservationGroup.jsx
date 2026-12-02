import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import { ArrowDown, ArrowUp, BellRing, BookCheck, ChevronDown, X } from 'lucide-react'
import Avatar from '../../../components/Avatar'
import StatusChip from '../../../components/StatusChip'
import BookCover from '../../catalog/components/BookCover'
import { formatDateTime, RESERVATION_STATUS } from '../../reservations/status'

const DAY_MS = 86_400_000

// a disabled button fires no events, so the tooltip needs a wrapper
function TipButton({ title, disabled, onClick, label, children }) {
  return (
    <Tooltip title={title}>
      <span>
        <IconButton size="small" disabled={disabled} onClick={onClick} aria-label={label}>
          {children}
        </IconButton>
      </span>
    </Tooltip>
  )
}

// one book (a DeskReservationGroup): a header row that expands into its queue.
// onAction(kind, entry): kind is 'up' | 'down' | 'cancel' | 'remind' | 'lend'; busyId disables the row being worked on
export default function ReservationGroup({ group, expanded, onToggle, onAction, busyId, now }) {
  const panelId = `queue-${group.bookId}`
  return (
    <li className="card overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-surface-2/50 sm:p-4"
      >
        <BookCover book={{ title: group.title, coverUrl: group.coverUrl }} small className="aspect-[2/3] w-10 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{group.title}</span>
          <span className="block truncate text-sm text-muted">{group.author}</span>
        </span>
        <span className="hidden flex-wrap justify-end gap-1.5 sm:flex">
          {group.readyCount > 0 && <StatusChip tone="green">{group.readyCount} đang giữ</StatusChip>}
          {group.waitingCount > 0 && <StatusChip tone="amber">{group.waitingCount} đang chờ</StatusChip>}
          <StatusChip tone="neutral">
            Kệ {group.availableCopies}/{group.totalCopies}
          </StatusChip>
        </span>
        <ChevronDown size={18} className={`shrink-0 text-muted transition-transform ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {expanded && (
        <ul id={panelId} className="divide-y divide-line border-t border-line">
          {group.entries.map((entry) => {
            const status = RESERVATION_STATUS[entry.status]
            const busy = busyId === entry.id
            const remindedRecently = entry.lastRemindedAt && now - Date.parse(entry.lastRemindedAt) < DAY_MS
            return (
              <li key={entry.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5 sm:px-4">
                <span className="tabular w-8 shrink-0 text-center text-sm font-semibold text-muted" title="Vị trí trong hàng chờ">
                  {entry.position ? `#${entry.position}` : '—'}
                </span>
                <span className="flex min-w-0 flex-1 basis-48 items-center gap-2.5">
                  <Avatar name={entry.memberName} src={entry.memberAvatarUrl} size={30} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{entry.memberName}</span>
                    <span className="block truncate text-xs text-muted">{entry.memberEmail}</span>
                  </span>
                </span>
                <span className="w-32 shrink-0 text-xs text-muted">
                  Đặt lúc
                  <span className="tabular block text-sm text-fg">{formatDateTime(entry.queuedAt)}</span>
                </span>
                <span className="flex w-44 shrink-0 flex-col items-start gap-0.5">
                  <StatusChip tone={status.tone}>{status.label}</StatusChip>
                  {entry.status === 'READY' && <span className="text-xs text-muted">Giữ đến {formatDateTime(entry.holdExpiresAt)}</span>}
                  {entry.lastRemindedAt && entry.status === 'READY' && (
                    <span className="text-xs text-muted">Đã nhắc {formatDateTime(entry.lastRemindedAt)}</span>
                  )}
                  {entry.closedAt && <span className="text-xs text-muted">{formatDateTime(entry.closedAt)}</span>}
                </span>
                <span className="ml-auto flex shrink-0 items-center gap-0.5">
                  {entry.status === 'WAITING' && (
                    <>
                      <TipButton title="Lên một bậc" label={`Đưa ${entry.memberName} lên`} disabled={busy || entry.position === 1} onClick={() => onAction('up', entry)}>
                        <ArrowUp size={16} />
                      </TipButton>
                      <TipButton
                        title="Xuống một bậc"
                        label={`Đưa ${entry.memberName} xuống`}
                        disabled={busy || entry.position === group.waitingCount}
                        onClick={() => onAction('down', entry)}
                      >
                        <ArrowDown size={16} />
                      </TipButton>
                    </>
                  )}
                  {entry.status === 'READY' && (
                    <>
                      <TipButton
                        title={remindedRecently ? 'Đã nhắc trong 24 giờ qua' : 'Nhắc bạn đọc đến nhận sách'}
                        label={`Nhắc ${entry.memberName} nhận sách`}
                        disabled={busy || remindedRecently}
                        onClick={() => onAction('remind', entry)}
                      >
                        <BellRing size={16} />
                      </TipButton>
                      <Button size="small" variant="contained" startIcon={<BookCheck size={15} />} disabled={busy} onClick={() => onAction('lend', entry)}>
                        Cho mượn
                      </Button>
                    </>
                  )}
                  {(entry.status === 'WAITING' || entry.status === 'READY') && (
                    <TipButton title="Hủy lượt đặt" label={`Hủy lượt đặt của ${entry.memberName}`} disabled={busy} onClick={() => onAction('cancel', entry)}>
                      <X size={16} />
                    </TipButton>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </li>
  )
}
