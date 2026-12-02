import { api } from './axiosClient'

export const wishlistApi = {
  // [{ book, notifyWhenAvailable }], newest first
  list: () => api.get('/me/wishlist').then((r) => r.data),
  add: (bookId) => api.put(`/me/wishlist/${bookId}`),
  remove: (bookId) => api.delete(`/me/wishlist/${bookId}`),
  clear: () => api.delete('/me/wishlist'),
  // "Báo khi có sách": the notification bell lists the book while a copy is on the shelf
  setNotify: (bookId, enabled) => api.put(`/me/wishlist/${bookId}/notify`, { enabled }),
}
