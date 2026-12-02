// Tiny toast store: call toast.success('...') from anywhere; <Toaster /> renders the list.
let toasts = []
let nextId = 0
const listeners = new Set()

function emit() {
  for (const listener of listeners) listener()
}

export function dismissToast(id) {
  toasts = toasts.filter((t) => t.id !== id)
  emit()
}

// options.action: { label, onClick } shows a button (e.g. "Hoàn tác"); such toasts stay a little longer
function push(type, message, duration, options = {}) {
  const id = ++nextId
  toasts = [...toasts.slice(-3), { id, type, message, action: options.action }] // keep at most 4 on screen
  emit()
  setTimeout(() => dismissToast(id), options.action ? duration + 2000 : duration)
}

export const toast = {
  success: (message, options) => push('success', message, 4000, options),
  error: (message, options) => push('error', message, 6000, options),
  info: (message, options) => push('info', message, 4000, options),
}

export function subscribeToasts(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getToasts() {
  return toasts
}
