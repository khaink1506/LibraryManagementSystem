import { api } from './axiosClient'

export const policyApi = {
  get: () => api.get('/admin/policy').then((r) => r.data),
  update: (body) => api.put('/admin/policy', body).then((r) => r.data),
  // any signed-in user: { holdPeriodDays }
  holdPeriod: () => api.get('/policy/hold-period').then((r) => r.data),
}
