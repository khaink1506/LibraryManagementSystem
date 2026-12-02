import { toApiError } from '../../api/errors'
import { loanApi } from '../../api/loanApi'
import { membershipApi } from '../../api/membershipApi'
import { reservationApi } from '../../api/reservationApi'
import { toast } from '../../lib/toast'

// The signed-in reader's plan and open items: drives the borrow buttons (plan limits, "already borrowing/reserved").
export async function loadReader() {
  const [subscription, loans, reservations] = await Promise.all([
    membershipApi.mySubscription(),
    loanApi.mine({ status: 'ACTIVE', size: 50 }),
    reservationApi.mine({ size: 50 }),
  ])
  return {
    plan: subscription.plan,
    activeLoans: loans.content,
    openReservations: reservations.content.filter((r) => r.status === 'WAITING' || r.status === 'READY'),
  }
}

export const noReader = () => Promise.resolve(null)

// what a borrow button should offer this reader for this book
export function borrowState(reader, book) {
  if (reader.activeLoans.some((loan) => loan.bookId === book.id)) return { kind: 'borrowing' }
  const existing = reader.openReservations.find((r) => r.bookId === book.id)
  if (existing) return { kind: 'reserved', reservation: existing }
  if (reader.openReservations.length >= reader.plan.maxActiveReservations) return { kind: 'limit' }
  return { kind: book.availableCopies > 0 ? 'borrow' : 'queue' }
}

// reserves (or holds, when a copy is free) and tells the reader what happened; true on success
export async function reserveWithToast(bookId) {
  try {
    const reservation = await reservationApi.reserve(bookId)
    toast.success(reservation.status === 'READY' ? 'Đã giữ sách cho bạn.' : `Đã đặt trước, bạn ở vị trí #${reservation.queuePosition}.`)
    return true
  } catch (apiError) {
    toast.error(toApiError(apiError).message)
    return false
  }
}
