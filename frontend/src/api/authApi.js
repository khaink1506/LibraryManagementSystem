import { api, refreshSession } from './axiosClient'

export const authApi = {
  register: (body) => api.post('/auth/register', body).then((r) => r.data),
  login: (body) => api.post('/auth/login', body).then((r) => r.data),
  refresh: refreshSession,
  logout: () => api.post('/auth/logout'),
  // signs out every other session; returns fresh tokens for this one ({ accessToken, user })
  changePassword: (body) => api.post('/auth/change-password', body).then((r) => r.data),
  // same answer whether or not the email has an account; the email links to /reset-password?token=...
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  // signs out every session of that account; the user then logs in with the new password
  resetPassword: (token, newPassword) => api.post('/auth/reset-password', { token, newPassword }),

  // the signed-in user's own account (all return the updated user)
  me: () => api.get('/me').then((r) => r.data),
  updateProfile: (body) => api.put('/me', body).then((r) => r.data),
  updateNotifications: (body) => api.put('/me/notifications', body).then((r) => r.data),
  uploadAvatar: (file) => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/me/avatar', form).then((r) => r.data)
  },
  // { booksRead }
  stats: () => api.get('/me/stats').then((r) => r.data),
}
