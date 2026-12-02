import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useSyncExternalStore } from 'react'
import { dismissToast, getToasts, subscribeToasts } from '../lib/toast'

const STYLES = {
  success: { icon: CircleCheck, className: 'chip-green' },
  error: { icon: CircleAlert, className: 'chip-red' },
  info: { icon: Info, className: 'chip-sky' },
}

export default function Toaster() {
  const toasts = useSyncExternalStore(subscribeToasts, getToasts)

  return (
    // top on phones (the bottom nav lives there), bottom-right on larger screens
    <div
      className="pointer-events-none fixed inset-x-4 top-4 z-[1600] flex flex-col items-center gap-2 sm:inset-x-auto sm:top-auto sm:right-6 sm:bottom-6 sm:items-end"
      role="status"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const { icon: Icon, className } = STYLES[t.type]
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, transition: { duration: 0.15 } }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-control border border-line bg-surface p-3.5 pr-2 shadow-lift"
            >
              <Icon size={20} className={`mt-px shrink-0 ${className}`} aria-hidden="true" />
              <p className="flex-1 text-sm leading-5 text-fg">{t.message}</p>
              {t.action && (
                <button
                  type="button"
                  onClick={() => {
                    dismissToast(t.id)
                    t.action.onClick()
                  }}
                  className="-my-0.5 rounded-md px-2 py-0.5 text-sm font-semibold text-accent transition-colors hover:bg-accent/10"
                >
                  {t.action.label}
                </button>
              )}
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="rounded-md p-1 text-muted transition-colors hover:bg-surface-2 hover:text-fg"
                aria-label="Đóng thông báo"
              >
                <X size={16} />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
