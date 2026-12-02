import Drawer from '@mui/material/Drawer'
import { ArrowRight, ExternalLink, X } from 'lucide-react'
import { useCallback } from 'react'
import { Link } from 'react-router'
import { bookApi } from '../../../api/bookApi'
import { useApiData } from '../../../api/useApiData'
import StatusChip from '../../../components/StatusChip'
import { ErrorState } from '../../../components/StatusStates'
import BookCover from '../../catalog/components/BookCover'
import { formatDay } from '../../loans/format'

const formatDateTime = (instant) => new Date(instant).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })

function Section({ title, count, children }) {
  return (
    <section>
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
        {title}
        {count != null && <span className="tabular rounded-full bg-surface-2 px-2 text-xs text-muted">{count}</span>}
      </h3>
      {children}
    </section>
  )
}

const Empty = ({ children }) => <p className="rounded-control bg-surface-2/60 px-3 py-3 text-sm text-muted">{children}</p>

// row: the AdminBookRow clicked in the table (shown at once); the activity loads behind it
export default function BookDetailDrawer({ row, onClose }) {
  const load = useCallback(() => bookApi.activity(row.id), [row.id])
  const activity = useApiData(load)

  return (
    <Drawer anchor="right" open onClose={onClose} slotProps={{ paper: { className: 'w-full max-w-[480px] !rounded-none' } }}>
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <h2 className="font-semibold">Chi tiết sách</h2>
        <button type="button" onClick={onClose} className="rounded-control p-2 text-muted hover:text-fg" aria-label="Đóng">
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col gap-6 overflow-y-auto p-5">
        <div className="flex gap-4">
          <BookCover book={row} className="aspect-[2/3] w-24 shrink-0" />
          <div className="min-w-0">
            <p className="text-lg leading-snug font-bold">{row.title}</p>
            <p className="text-sm text-muted">{row.author}</p>
            {row.isbn && <p className="mt-1 font-mono text-xs text-muted">ISBN {row.isbn}</p>}
            <div className="mt-2">
              {row.active ? <StatusChip tone="green">Đang hiển thị</StatusChip> : <StatusChip tone="neutral">Đã ẩn</StatusChip>}
            </div>
            {row.active && (
              <Link to={`/books/${row.id}`} target="_blank" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
                Xem trang bạn đọc <ExternalLink size={12} aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>

        <dl className="grid grid-cols-4 gap-2 text-center">
          {[
            ['Tổng', row.totalCopies],
            ['Còn', row.availableCopies],
            ['Đang giữ', row.onHoldCopies],
            ['Đang mượn', row.borrowedCopies],
          ].map(([label, value]) => (
            <div key={label} className="rounded-control border border-line p-2.5">
              <dd className="tabular text-xl font-bold">{value}</dd>
              <dt className="text-[11px] text-muted">{label}</dt>
            </div>
          ))}
        </dl>

        {activity.loading && <div className="skeleton h-48" aria-hidden="true" />}
        {activity.error && <ErrorState message={activity.error.message} onRetry={activity.reload} />}
        {activity.data && (
          <>
            <Section title="Lịch sử tồn kho">
              {activity.data.inventory.length === 0 ? (
                <Empty>Chưa có thay đổi nào được ghi lại (lịch sử bắt đầu từ khi cập nhật hệ thống).</Empty>
              ) : (
                <ol className="divide-y divide-line rounded-control border border-line">
                  {activity.data.inventory.map((entry, i) => {
                    const diff = entry.toTotal - entry.fromTotal
                    return (
                      <li key={i} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                        <span className="tabular flex items-center gap-1.5 font-semibold">
                          {entry.fromTotal} <ArrowRight size={13} className="text-muted" aria-label="thành" /> {entry.toTotal}
                        </span>
                        <span className={`tabular text-xs font-semibold ${diff >= 0 ? 'text-[#079455] dark:text-[#47cd89]' : 'text-[#d92d20] dark:text-[#f97066]'}`}>
                          {diff >= 0 ? `+${diff}` : diff}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-xs text-muted">
                          {{ CREATED: 'Tạo sách', LOST: 'Mất khi trả' }[entry.reason] ?? 'Chỉnh tồn kho'}
                          {entry.changedBy && ` · ${entry.changedBy}`}
                        </span>
                        <span className="tabular shrink-0 text-xs text-muted">{formatDateTime(entry.at)}</span>
                      </li>
                    )
                  })}
                </ol>
              )}
            </Section>

            <Section title="Đang mượn" count={activity.data.borrowers.length}>
              {activity.data.borrowers.length === 0 ? (
                <Empty>Không có ai đang mượn cuốn này.</Empty>
              ) : (
                <ul className="divide-y divide-line rounded-control border border-line">
                  {activity.data.borrowers.map((b) => (
                    <li key={b.loanId} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{b.userName}</span>
                        <span className="block truncate text-xs text-muted">{b.userEmail}</span>
                      </span>
                      <span className="text-right text-xs">
                        <span className="tabular block">Hạn {formatDay(b.dueDate)}</span>
                        {b.overdue && <StatusChip tone="red">Quá hạn</StatusChip>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Hàng đợi" count={activity.data.queue.length}>
              {activity.data.queue.length === 0 ? (
                <Empty>Không có ai đặt trước cuốn này.</Empty>
              ) : (
                <ol className="divide-y divide-line rounded-control border border-line">
                  {activity.data.queue.map((q) => (
                    <li key={q.reservationId} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                      <span className="tabular w-7 text-center text-xs font-bold text-muted">{q.position ? `#${q.position}` : '–'}</span>
                      <span className="min-w-0 flex-1 truncate font-medium">{q.userName}</span>
                      {q.status === 'READY' ? (
                        <span className="text-right text-xs">
                          <StatusChip tone="green">Đang giữ</StatusChip>
                          <span className="tabular mt-0.5 block text-muted">đến {formatDateTime(q.holdExpiresAt)}</span>
                        </span>
                      ) : (
                        <span className="tabular text-xs text-muted">đặt {formatDateTime(q.queuedAt)}</span>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </Section>
          </>
        )}
      </div>
    </Drawer>
  )
}
