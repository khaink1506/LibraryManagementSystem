const VND = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })

export const formatMoney = (amount) => VND.format(amount)

export const formatPrice = (amount) => (amount === 0 ? 'Miễn phí' : VND.format(amount))

export const formatDuration = (days) => (days == null ? 'Không thời hạn' : `${days} ngày`)

export const formatDate = (instant) => (instant ? new Date(instant).toLocaleDateString('vi-VN') : 'Không thời hạn')

// { daysLeft, ratio } of a subscription with an end date, or null for one that never ends
export function subscriptionProgress(subscription) {
  if (!subscription.endsAt) return null
  const start = new Date(subscription.startsAt).getTime()
  const end = new Date(subscription.endsAt).getTime()
  const now = Date.now()
  return {
    daysLeft: Math.max(0, Math.ceil((end - now) / 86_400_000)),
    ratio: end > start ? (end - now) / (end - start) : 0,
  }
}

// limits shown on plan cards and the profile, in one place so they always read the same
export function planBenefits(plan) {
  return [
    `Mượn tối đa ${plan.maxActiveLoans} cuốn cùng lúc`,
    `Mỗi lần mượn ${plan.loanPeriodDays} ngày`,
    `Gia hạn tối đa ${plan.maxRenewals} lần`,
    `Đặt trước tối đa ${plan.maxActiveReservations} cuốn`,
  ]
}
