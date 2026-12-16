import Popover from '@mui/material/Popover'
import { AlarmClock, Bell, BellOff, HandCoins } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router'
import { fineApi } from '../../api/fineApi'
import { loanApi } from '../../api/loanApi'
import { daysUntil } from '../../features/loans/format'
import { formatMoney } from '../../lib/format'
import { ICON_BUTTON } from './ThemeToggle'

const DUE_SOON_DAYS = 3

const TONES = {
  red: 'bg-[#d92d20]/10 text-[#d92d20] dark:text-[#f97066]',
  amber: 'bg-[#f79009]/10 text-[#b54708] dark:text-[#fdb022]',
}

// shortcut: there is no notification table; the list is rebuilt from loans and fines each time.
// Add a real notifications API if readers need read/unread state or history.
// dueReminders: the reader's setting on the profile page
async function loadNotifications({ dueReminders }) {
  const [loans, fines] = await Promise.all([loanApi.mine({ status: 'ACTIVE', size: 50 }), fineApi.mine()])
  const items = []
  for (const loan of dueReminders ? loans.content : []) {
    const left = daysUntil(loan.dueDate)
    if (left < 0) {
      items.push({ key: `loan-${loan.id}`, tone: 'red', icon: AlarmClock, to: '/me/loans', text: `“${loan.bookTitle}” đã quá hạn ${-left} ngày` })
    } else if (left <= DUE_SOON_DAYS) {
      const when = left === 0 ? 'hôm nay' : `sau ${left} ngày`
      items.push({ key: `loan-${loan.id}`, tone: 'amber', icon: AlarmClock, to: '/me/loans', text: `“${loan.bookTitle}” đến hạn trả ${when}` })
    }
  }
  if (fines.unpaidTotalMinor > 0) {
    items.push({ key: 'fines', tone: 'red', icon: HandCoins, to: '/me/fines', text: `Bạn có ${formatMoney(fines.unpaidTotalMinor)} tiền phạt chưa trả` })
  }
  return items
}

export default function NotificationBell() {
  const [anchor, setAnchor] = useState(null)
  const [items, setItems] = useState(null)
  const dueReminders = useSelector((state) => state.auth.user?.notifyDueReminders ?? true)

  // failures keep the previous list: the bell is a hint, the real pages show errors properly.
  // Rebuilt when the setting changes, so toggling it on the profile page takes effect at once.
  const refresh = useCallback(
    () => loadNotifications({ dueReminders }).then(setItems, () => {}),
    [dueReminders],
  )

  useEffect(() => {
    refresh()
  }, [refresh])

  const count = items?.length ?? 0
  const close = () => setAnchor(null)

  return (
    <>
      <button
        type="button"
        className={`${ICON_BUTTON} relative`}
        onClick={(event) => {
          setAnchor(event.currentTarget)
          refresh()
        }}
        aria-label={count > 0 ? `Thông báo, ${count} mục mới` : 'Thông báo'}
        aria-haspopup="dialog"
        aria-expanded={Boolean(anchor)}
      >
        <Bell size={19} aria-hidden="true" />
        {count > 0 && (
          <span className="tabular absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f04438] px-1 text-[10px] leading-none font-bold text-white ring-2 ring-[var(--surface)]">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { className: 'mt-2 w-[340px] max-w-[calc(100vw-32px)] !rounded-2xl', elevation: 1 } }}
      >
        <div className="border-b border-line px-4 py-3">
          <p className="font-semibold">Thông báo</p>
        </div>
        {count === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-8 text-center text-sm text-muted">
            <BellOff size={22} aria-hidden="true" />
            Không có gì cần bạn chú ý.
          </div>
        ) : (
          <ul className="max-h-96 overflow-y-auto py-1.5">
            {items.map(({ key, tone, icon: Icon, to, text }) => (
              <li key={key}>
                <Link to={to} onClick={close} className="flex items-start gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-surface-2">
                  <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${TONES[tone]}`}>
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <span className="pt-1.5 leading-snug">{text}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Popover>
    </>
  )
}
