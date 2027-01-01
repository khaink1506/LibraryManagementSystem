import { api } from './axiosClient'

export const authorApi = {
  search: (params) => api.get('/admin/authors', { params }).then((r) => r.data),
  create: (body) => api.post('/admin/authors', body).then((r) => r.data),
  update: (id, body) => api.put(`/admin/authors/${id}`, body).then((r) => r.data),
  remove: (id) => api.delete(`/admin/authors/${id}`),
}
