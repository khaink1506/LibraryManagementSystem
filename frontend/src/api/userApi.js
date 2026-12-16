import { api } from './axiosClient'

export const userApi = {
  // params: { q, role, status: ACTIVE|BLOCKED, page }; rows are AdminUserRow { user, enabled,
  // activeLoans, outstandingFinesMinor }
  adminSearch: (params) => api.get('/admin/users', { params }).then((r) => r.data),
  changeRole: (id, role) => api.patch(`/admin/users/${id}/role`, { role }).then((r) => r.data),
  // enabled=false blocks: signs the user out; returns the updated row
  setStatus: (id, enabled) => api.patch(`/admin/users/${id}/status`, { enabled }).then((r) => r.data),
}
