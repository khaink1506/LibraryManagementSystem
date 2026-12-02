import { useSelector } from 'react-redux'
import { Navigate, useLocation } from 'react-router'
import { hasRole } from '../features/auth/roles'
import { ErrorState, LoadingState } from './StatusStates'

// UX guard only: hiding a page is not security, every API call is still checked by the backend
export default function RequireRole({ role = 'MEMBER', children }) {
  const { user, status } = useSelector((state) => state.auth)
  const location = useLocation()

  if (status === 'checking') return <LoadingState label="Đang kiểm tra phiên đăng nhập..." />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (!hasRole(user, role)) return <ErrorState message="Bạn không có quyền truy cập trang này." />
  return children
}
