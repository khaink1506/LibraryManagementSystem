import { api } from './axiosClient'

export const reviewApi = {
  // params: { page, size, sort } e.g. sort: 'helpfulCount,desc'
  forBook: (bookId, params) => api.get(`/books/${bookId}/reviews`, { params }).then((r) => r.data),
  // { counts: [1-star, 2-star, 3-star, 4-star, 5-star] }
  summary: (bookId) => api.get(`/books/${bookId}/reviews/summary`).then((r) => r.data),
  myStatus: (bookId) => api.get(`/me/reviews/book/${bookId}`).then((r) => r.data),
  create: (bookId, body) => api.post(`/books/${bookId}/reviews`, body).then((r) => r.data),
  update: (id, body) => api.put(`/me/reviews/${id}`, body).then((r) => r.data),
  remove: (id) => api.delete(`/me/reviews/${id}`),
  // both return { helpfulCount, votedByMe }
  markHelpful: (id) => api.put(`/me/reviews/${id}/helpful`).then((r) => r.data),
  unmarkHelpful: (id) => api.delete(`/me/reviews/${id}/helpful`).then((r) => r.data),
  // flag another reader's review for the admin; a repeat by the same reader changes nothing
  report: (id, reason) => api.post(`/me/reviews/${id}/report`, { reason }),

  // admin moderation; params: { status: PUBLISHED|HIDDEN|REPORTED, rating: 1..5, q, page, size }; rows are AdminReviewRow
  adminList: (params) => api.get('/admin/reviews', { params }).then((r) => r.data),
  // these return AdminReviewDetail { review, reports: [{ reporter, reason, createdAt }] }
  adminDetail: (id) => api.get(`/admin/reviews/${id}`).then((r) => r.data),
  hide: (id, reason) => api.post(`/admin/reviews/${id}/hide`, { reason }).then((r) => r.data),
  unhide: (id) => api.post(`/admin/reviews/${id}/unhide`).then((r) => r.data),
  dismissReports: (id) => api.post(`/admin/reviews/${id}/dismiss-reports`).then((r) => r.data),
  adminRemove: (id) => api.delete(`/admin/reviews/${id}`),
}
