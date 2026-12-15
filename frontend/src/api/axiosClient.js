import axios from 'axios'

export const api = axios.create({ baseURL: '/api' })

let store
let handlers
let refreshing = null

// called once from main.jsx; injecting the store avoids an import cycle between this file and authSlice
export function attachStore(appStore, { onRefreshed, onExpired }) {
  store = appStore
  handlers = { onRefreshed, onExpired }
}

// every JSON body is { success, data } or { success, code, message, errors }; callers only want data.
// Downloads (Blob) and images have no "success" field and pass through untouched.
const isEnvelope = (body) => body !== null && typeof body === 'object' && typeof body.success === 'boolean'

function unwrap(response) {
  if (isEnvelope(response.data)) response.data = response.data.data
  return response
}

// one refresh at a time: the backend treats a reused refresh token as theft and ends every session
export function refreshSession() {
  refreshing ??= axios
    .post('/api/auth/refresh')
    .then((response) => unwrap(response).data)
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

api.interceptors.request.use((config) => {
  const token = store?.getState().auth.accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// access token expired -> refresh once, then replay the original request
api.interceptors.response.use(
  unwrap,
  async (error) => {
    const original = error.config
    const isAuthCall = original?.url?.startsWith('/auth/')
    if (error.response?.status !== 401 || isAuthCall || original._retried) throw error
    original._retried = true
    try {
      handlers.onRefreshed(await refreshSession())
      return api(original)
    } catch {
      handlers.onExpired()
      throw error
    }
  },
)
