// CASH / TRANSFER: recorded at the desk; the others only appear on payments made online before that was removed
export const METHOD_LABELS = {
  CARD: 'Thẻ ngân hàng',
  EWALLET: 'Ví điện tử',
  BANK: 'Chuyển khoản ngân hàng',
  CASH: 'Tiền mặt tại quầy',
  TRANSFER: 'Chuyển khoản (thư viện xác nhận)',
}

export const remainingOf = (fine) => (fine.status === 'UNPAID' ? fine.amountMinor - fine.paidMinor : 0)

// { label, tone } for StatusChip; "partially paid" is an UNPAID fine with something already paid
export function fineStatus(fine) {
  if (fine.status === 'PAID') return { label: 'Đã trả', tone: 'green' }
  if (fine.status === 'WAIVED') return { label: 'Đã miễn', tone: 'neutral' }
  if (fine.paidMinor > 0) return { label: 'Trả một phần', tone: 'amber' }
  return { label: 'Chưa trả', tone: 'red' }
}

export const formatDateTime = (instant) => new Date(instant).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
