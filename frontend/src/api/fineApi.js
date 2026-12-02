import { api } from './axiosClient'

export const fineApi = {
  mine: () => api.get('/me/fines').then((r) => r.data),
  // simulated gateway: body { fineIds, amountMinor, method: CARD|EWALLET|BANK, cardLast4 }; a declined payment
  // comes back normally with status FAILED
  pay: (body) => api.post('/me/fines/payments', body).then((r) => r.data),
  payments: (params) => api.get('/me/fines/payments', { params }).then((r) => r.data),
  receipt: (code) => api.get(`/me/fines/payments/${code}`).then((r) => r.data),

  // admin
  // params: { status: UNPAID|PAID|WAIVED (omit for all), page }
  list: (params) => api.get('/admin/fines', { params }).then((r) => r.data),
  waive: (id, reason) => api.post(`/admin/fines/${id}/waive`, { reason }).then((r) => r.data),
  // { outstandingMinor, outstandingCount, collectedThisMonthMinor, waivedMinor, waivedCount }
  summary: () => api.get('/admin/fines/summary').then((r) => r.data),
  // { fine, payments: [{ code, method, amountMinor, createdAt, recordedBy, note }] }
  detail: (id) => api.get(`/admin/fines/${id}`).then((r) => r.data),
  // money received at the desk; body { amountMinor, method: CASH|TRANSFER, note }; returns the detail
  recordPayment: (id, body) => api.post(`/admin/fines/${id}/payments`, body).then((r) => r.data),
}
