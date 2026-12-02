import { api } from './axiosClient'

export const bookApi = {
  // params: { q, genreId: [..], author: [..], availability, minRating, yearFrom, yearTo, page, size, sort }.
  // indexes: null sends arrays as genreId=1&genreId=2, the form Spring binds to a List
  search: (params) => api.get('/books', { params, paramsSerializer: { indexes: null } }).then((r) => r.data),
  popular: () => api.get('/books/popular').then((r) => r.data),
  // [{ name, bookCount }]
  authors: (q) => api.get('/books/authors', { params: { q } }).then((r) => r.data),
  // { min, max } publication years
  yearRange: () => api.get('/books/year-range').then((r) => r.data),
  get: (id) => api.get(`/books/${id}`).then((r) => r.data),

  // params: { q, genreId: [..], availability, status: ACTIVE|HIDDEN|ALL, page, size, sort }; rows are AdminBookRow
  adminSearch: (params) => api.get('/admin/books', { params, paramsSerializer: { indexes: null } }).then((r) => r.data),
  // same filters; downloads sach.csv (fetched with the token, then saved through a temporary link)
  exportCsv: async (params) => {
    const response = await api.get('/admin/books/export.csv', { params, paramsSerializer: { indexes: null }, responseType: 'blob' })
    const url = URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = url
    link.download = 'sach.csv'
    link.click()
    URL.revokeObjectURL(url)
  },
  // { inventory: [...], borrowers: [...], queue: [...] }
  activity: (id) => api.get(`/admin/books/${id}/activity`).then((r) => r.data),
  // returns { url: '/api/covers/...' } to put in coverUrl
  uploadCover: (file) => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/admin/books/cover', form).then((r) => r.data)
  },
  adminGet: (id) => api.get(`/admin/books/${id}`).then((r) => r.data),
  create: (body) => api.post('/admin/books', body).then((r) => r.data),
  update: (id, body) => api.put(`/admin/books/${id}`, body).then((r) => r.data),
  setTotalCopies: (id, totalCopies) => api.patch(`/admin/books/${id}/inventory`, { totalCopies }).then((r) => r.data),
  hide: (id) => api.delete(`/admin/books/${id}`),
  restore: (id) => api.post(`/admin/books/${id}/restore`).then((r) => r.data),
}
