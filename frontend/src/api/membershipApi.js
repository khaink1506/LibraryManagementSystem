import { api } from './axiosClient'

export const membershipApi = {
  plans: () => api.get('/plans').then((r) => r.data),
  mySubscription: () => api.get('/me/subscription').then((r) => r.data),
  // simulated gateway: body { planId, billing: PERIOD|YEAR, method, cardLast4 }; a declined payment comes back with status FAILED
  purchase: (body) => api.post('/me/subscription', body).then((r) => r.data),
  // back to the default plan now, no refund
  cancelSubscription: () => api.delete('/me/subscription').then((r) => r.data),

  adminPlans: () => api.get('/admin/plans').then((r) => r.data),
  createPlan: (body) => api.post('/admin/plans', body).then((r) => r.data),
  updatePlan: (id, body) => api.put(`/admin/plans/${id}`, body).then((r) => r.data),
  // only for a plan nobody ever subscribed to or paid for; otherwise 409 PLAN_IN_USE (deactivate it instead)
  deletePlan: (id) => api.delete(`/admin/plans/${id}`),
  // params: { status: ACTIVE|EXPIRED|CANCELLED, planId, q, page }; rows are SubscriptionRow
  subscriptions: (params) => api.get('/admin/subscriptions', { params }).then((r) => r.data),
  userSubscription: (userId) => api.get(`/admin/users/${userId}/subscription`).then((r) => r.data),
  assignPlan: (userId, planId) => api.put(`/admin/users/${userId}/subscription`, { planId }).then((r) => r.data),
}
