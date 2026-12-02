// labels shared by the admin payments page and its drawer
export const PAYMENT_TYPES = { FINE: 'Phạt', PLAN: 'Gói' }

// the simulated gateway answers at once: a payment is never pending or refunded
export const PAYMENT_STATUS = {
  SUCCEEDED: { label: 'Thành công', tone: 'green' },
  FAILED: { label: 'Thất bại', tone: 'red' },
}
