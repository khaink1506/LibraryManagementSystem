import { api } from './axiosClient'

// admin: every fine and plan payment, online and at the desk
export const paymentApi = {
  // params: { type: FINE|PLAN, status: SUCCEEDED|FAILED, source: ONLINE|DESK, from, to (yyyy-mm-dd), q, page, size }
  list: (params) => api.get('/admin/payments', { params }).then((r) => r.data),
  // { payment, recordedBy, note, items: [{ title, detail, amountMinor }], timeline: [{ type, at, detail }] }
  detail: (code) => api.get(`/admin/payments/${encodeURIComponent(code)}`).then((r) => r.data),
  // same filters, all pages; downloads thanh-toan.csv (fetched with the token, then saved through a temporary link)
  exportCsv: async (params) => {
    const response = await api.get('/admin/payments/export.csv', { params, responseType: 'blob' })
    const url = URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = url
    link.download = 'thanh-toan.csv'
    link.click()
    URL.revokeObjectURL(url)
  },
}
