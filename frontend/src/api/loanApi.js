import { api } from './axiosClient'

export const loanApi = {
  mine: (params) => api.get('/me/loans', { params }).then((r) => r.data),
  renew: (id) => api.post(`/me/loans/${id}/renew`).then((r) => r.data),
  // { maxActive, periodDays, maxRenewals }: the same for every reader
  limits: () => api.get('/me/loans/limits').then((r) => r.data),

  // librarian desk
  searchMembers: (params) => api.get('/desk/members', { params }).then((r) => r.data),
  member: (userId) => api.get(`/desk/members/${userId}`).then((r) => r.data),
  checkout: (userId, bookId) => api.post('/desk/loans', { userId, bookId }).then((r) => r.data),
  // params: { tab: ALL|ACTIVE|OVERDUE|RETURNED, q, from, to (yyyy-mm-dd borrowed dates), page, size, sort }; rows are DeskLoanRow
  deskLoans: (params) => api.get('/desk/loans', { params }).then((r) => r.data),
  // condition: GOOD | DAMAGED | LOST; without it the server records GOOD
  returnLoan: (id, condition) => api.post(`/desk/loans/${id}/return`, condition ? { condition } : undefined).then((r) => r.data),
  renewAtDesk: (id) => api.post(`/desk/loans/${id}/renew`).then((r) => r.data),
}
