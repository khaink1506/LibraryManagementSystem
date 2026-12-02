import { api } from './axiosClient'

// range params: { from, to } as yyyy-mm-dd (at most 366 days)
export const analyticsApi = {
  summary: () => api.get('/admin/analytics/summary').then((r) => r.data),
  loansTrend: (params) => api.get('/admin/analytics/loans-trend', { params }).then((r) => r.data),
  // [{ key: books|activeLoans|overdue|revenue, value, previous, series: [per day] }]
  kpis: (params) => api.get('/admin/analytics/kpis', { params }).then((r) => r.data),
  // [{ id, title, author, coverUrl, count }]
  topBooks: (params) => api.get('/admin/analytics/top-books', { params }).then((r) => r.data),
  // [{ id, label: plan name, count }]
  newSubscriptions: (params) => api.get('/admin/analytics/new-subscriptions', { params }).then((r) => r.data),
  overdueLoans: (params) => api.get('/admin/analytics/overdue-loans', { params }).then((r) => r.data),
  recentPayments: (params) => api.get('/admin/analytics/recent-payments', { params }).then((r) => r.data),
  genres: () => api.get('/admin/analytics/genres').then((r) => r.data),
  fines: () => api.get('/admin/analytics/fines').then((r) => r.data),
  // "Nhắc trả": shown in the reader's notification bell; once per 24 hours
  remind: (loanId) => api.post(`/admin/loans/${loanId}/remind`).then((r) => r.data),
}
