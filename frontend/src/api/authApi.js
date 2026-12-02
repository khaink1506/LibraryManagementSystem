import { api, refreshSession } from './axiosClient'

export const authApi = {
  register: (body) => api.post('/auth/register', body).then((r) => r.data),
  login: (body) => api.post('/auth/login', body).then((r) => r.data),
  refresh: refreshSession,
  logout: () => api.post('/auth/logout'),
  // signs out every other session; returns fresh tokens for this one ({ accessToken, user })
  changePassword: (body) => api.post('/auth/change-password', body).then((r) => r.data),

  // the signed-in user's own account (all return the updated user)
  me: () => api.get('/me').then((r) => r.data),
  updateProfile: (body) => api.put('/me', body).then((r) => r.data),
  updateNotifications: (body) => api.put('/me/notifications', body).then((r) => r.data),
  uploadAvatar: (file) => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/me/avatar', form).then((r) => r.data)
  },
  // { booksRead, reviewsWritten }
  stats: () => api.get('/me/stats').then((r) => r.data),
  // latest fine and plan payments: [{ code, kind: FINE|PLAN, description, method, cardLast4, amountMinor, status, createdAt }]
  payments: () => api.get('/me/payments').then((r) => r.data),
}
