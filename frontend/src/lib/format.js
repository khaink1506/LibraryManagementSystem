const VND = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })

export const formatMoney = (amount) => VND.format(amount)

export const formatDate = (instant) => (instant ? new Date(instant).toLocaleDateString('vi-VN') : 'Không thời hạn')
