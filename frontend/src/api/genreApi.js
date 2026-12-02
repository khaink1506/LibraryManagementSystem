import { api } from './axiosClient'

export const genreApi = {
  tree: () => api.get('/genres/tree').then((r) => r.data),
  // same shape as tree(), plus inactive genres
  adminTree: () => api.get('/admin/genres/tree').then((r) => r.data),
  create: (body) => api.post('/admin/genres', body).then((r) => r.data),
  update: (id, body) => api.put(`/admin/genres/${id}`, body).then((r) => r.data),
  remove: (id) => api.delete(`/admin/genres/${id}`),
}
