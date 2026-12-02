// tone: StatusChip tone
export const RESERVATION_STATUS = {
  WAITING: { label: 'Đang chờ', tone: 'amber' },
  READY: { label: 'Sẵn sàng nhận', tone: 'green' },
  FULFILLED: { label: 'Đã nhận sách', tone: 'neutral' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
  EXPIRED: { label: 'Quá hạn nhận', tone: 'red' },
}

export const formatDateTime = (instant) => new Date(instant).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })

// one sentence telling the reader what happens next
export function reservationHint(reservation) {
  if (reservation.status === 'READY') return `Sách đang được giữ cho bạn đến ${formatDateTime(reservation.holdExpiresAt)}. Hãy đến quầy để nhận.`
  if (reservation.status === 'WAITING') return `Bạn đang ở vị trí #${reservation.queuePosition} trong hàng đợi.`
  return null
}
