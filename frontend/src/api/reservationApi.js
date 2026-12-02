import { api } from './axiosClient'

export const reservationApi = {
  mine: (params) => api.get('/me/reservations', { params }).then((r) => r.data),
  reserve: (bookId) => api.post('/me/reservations', { bookId }).then((r) => r.data),
  cancel: (id) => api.post(`/me/reservations/${id}/cancel`).then((r) => r.data),

  // desk: params { status: OPEN|ALL|WAITING|READY|FULFILLED|CANCELLED|EXPIRED, q, page, size }; a page of DeskReservationGroup (one per book)
  desk: (params) => api.get('/desk/reservations', { params }).then((r) => r.data),
  // direction: UP | DOWN, one place in the book's queue
  move: (id, direction) => api.post(`/desk/reservations/${id}/move`, null, { params: { direction } }),
  cancelAtDesk: (id) => api.post(`/desk/reservations/${id}/cancel`).then((r) => r.data),
  remind: (id) => api.post(`/desk/reservations/${id}/remind`).then((r) => r.data),
}
