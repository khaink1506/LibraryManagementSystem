import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { RouterProvider } from 'react-router'
import GlobalStyles from '@mui/material/GlobalStyles'
import { StyledEngineProvider, ThemeProvider } from '@mui/material/styles'
import { attachStore } from './api/axiosClient'
import { router } from './app/router.jsx'
import { store } from './app/store'
import { theme } from './app/theme'
import Toaster from './components/Toaster'
import { MotionConfig } from 'motion/react'
import { restoreSession, sessionCleared, sessionRefreshed } from './features/auth/authSlice'
import './index.css'

attachStore(store, {
  onRefreshed: (session) => store.dispatch(sessionRefreshed(session)),
  onExpired: () => store.dispatch(sessionCleared()),
})
// once, outside React: StrictMode runs effects twice in dev, and a doubled refresh would look like token theft
store.dispatch(restoreSession())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* puts MUI styles in the "mui" CSS layer declared in index.css */}
    <StyledEngineProvider enableCssLayer>
      <GlobalStyles styles="@layer theme, base, mui, components, utilities;" />
      <ThemeProvider theme={theme} defaultMode="system">
        {/* reducedMotion="user": animations are skipped when the OS asks for less motion */}
        <MotionConfig reducedMotion="user">
          <Provider store={store}>
            <RouterProvider router={router} />
          </Provider>
          <Toaster />
        </MotionConfig>
      </ThemeProvider>
    </StyledEngineProvider>
  </StrictMode>,
)
