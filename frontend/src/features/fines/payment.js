export { METHOD_LABELS } from '../payments/methods'

// smallest payment the backend accepts, unless less than that is owed (FinePaymentService.MIN_PAYMENT_MINOR)
export const MIN_PAYMENT = 1000

export const remainingOf = (fine) => (fine.status === 'UNPAID' ? fine.amountMinor - fine.paidMinor : 0)

// { label, tone } for StatusChip; "partially paid" is an UNPAID fine with something already paid
export function fineStatus(fine) {
  if (fine.status === 'PAID') return { label: 'Đã trả', tone: 'green' }
  if (fine.status === 'WAIVED') return { label: 'Đã miễn', tone: 'neutral' }
  if (fine.paidMinor > 0) return { label: 'Trả một phần', tone: 'amber' }
  return { label: 'Chưa trả', tone: 'red' }
}

export const formatDateTime = (instant) => new Date(instant).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
