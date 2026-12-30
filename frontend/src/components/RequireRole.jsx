import Button from '@mui/material/Button'
import { ArrowLeft, ShieldAlert } from 'lucide-react'
import { useSelector } from 'react-redux'
import { Link, Navigate, useLocation } from 'react-router'
import { hasRole } from '../features/auth/roles'
import { EmptyState, LoadingState } from './StatusStates'

// UX guard only: hiding a page is not security, every API call is still checked by the backend
export default function RequireRole({ role = 'MEMBER', children }) {
  const { user, status } = useSelector((state) => state.auth)
  const location = useLocation()

  if (status === 'checking') return <LoadingState label="Đang kiểm tra phiên đăng nhập..." />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (!hasRole(user, role)) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Không có quyền truy cập"
        message="Tài khoản của bạn không được phép xem trang này."
        action={
          <Button component={Link} to="/" variant="contained" startIcon={<ArrowLeft size={18} />}>
            Về trang chủ
          </Button>
        }
      />
    )
  }
  return children
}
