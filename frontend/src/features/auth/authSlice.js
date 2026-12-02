import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { authApi } from '../../api/authApi'
import { toApiError } from '../../api/errors'

// the access token lives only in memory (Redux), never in localStorage; the refresh token is an HttpOnly cookie
export const restoreSession = createAsyncThunk('auth/restore', () => authApi.refresh())

export const login = createAsyncThunk('auth/login', (credentials, { rejectWithValue }) =>
  authApi.login(credentials).catch((error) => rejectWithValue(toApiError(error))),
)

// clear the local session even if the server cannot be reached
export const logout = createAsyncThunk('auth/logout', () => authApi.logout().catch(() => {}))

const authSlice = createSlice({
  name: 'auth',
  // 'checking' until the startup refresh answers, so protected pages do not redirect to login too early
  initialState: { accessToken: null, user: null, status: 'checking' },
  reducers: {
    sessionRefreshed(state, { payload }) {
      state.accessToken = payload.accessToken
      state.user = payload.user
    },
    // after the profile page saves: navbar, avatar and notification bell follow at once
    userUpdated(state, { payload }) {
      state.user = payload
    },
    sessionCleared(state) {
      state.accessToken = null
      state.user = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.fulfilled, (state, { payload }) => {
        state.accessToken = payload.accessToken
        state.user = payload.user
        state.status = 'ready'
      })
      .addCase(restoreSession.rejected, (state) => {
        state.status = 'ready'
      })
      .addCase(login.fulfilled, (state, { payload }) => {
        state.accessToken = payload.accessToken
        state.user = payload.user
      })
      .addCase(logout.fulfilled, (state) => {
        state.accessToken = null
        state.user = null
      })
  },
})

export const { sessionRefreshed, sessionCleared, userUpdated } = authSlice.actions
export default authSlice.reducer
