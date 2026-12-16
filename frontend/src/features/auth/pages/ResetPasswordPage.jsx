import Alert from '@mui/material/Alert'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { authApi } from '../../../api/authApi'
import { toApiError } from '../../../api/errors'
import { AuthHeading, SubmitButton } from '../components/AuthParts'
import PasswordField from '../components/PasswordField'
import PasswordStrength from '../components/PasswordStrength'

// opened from the "forgot password" email: /reset-password?token=...
export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const [form, setForm] = useState({ password: '', confirmPassword: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const linkProblem = (
    <Link to="/forgot-password" className="font-semibold underline">
      Gửi lại link mới
    </Link>
  )

  async function handleSubmit(event) {
    event.preventDefault()
    const errors = {}
    if (form.password.length < 8) errors.password = 'Mật khẩu phải có ít nhất 8 ký tự'
    if (form.confirmPassword !== form.password) errors.confirmPassword = 'Mật khẩu nhập lại không khớp'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    setError(null)
    try {
      await authApi.resetPassword(token, form.password)
      setDone(true)
    } catch (raw) {
      const apiError = toApiError(raw)
      // the backend reports the 72-byte BCrypt limit under its own property name
      const passwordError = apiError.fieldErrors.newPassword ?? apiError.fieldErrors.newPasswordWithinBcryptLimit
      if (passwordError) setFieldErrors({ password: passwordError })
      else setError(apiError)
      setSubmitting(false)
    }
  }

  const backToLogin = (
    <Link to="/login" className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
      <ArrowLeft size={16} aria-hidden="true" /> Quay lại đăng nhập
    </Link>
  )

  if (done) {
    return (
      <div className="text-center" role="status">
        <span className="accent-gradient mx-auto flex size-16 items-center justify-center rounded-2xl text-white shadow-lift">
          <ShieldCheck size={30} aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-[28px] leading-tight font-bold tracking-[-0.02em]">Đã đặt lại mật khẩu</h1>
        <p className="mt-3 text-sm text-muted">Mọi phiên đăng nhập cũ đã được đăng xuất. Hãy đăng nhập bằng mật khẩu mới.</p>
        <div>{backToLogin}</div>
      </div>
    )
  }

  if (!token) {
    return (
      <>
        <AuthHeading title="Link không hợp lệ" subtitle="Link đặt lại mật khẩu bị thiếu mã. Hãy mở lại link trong email." />
        <Alert severity="warning">Link không đầy đủ. {linkProblem}</Alert>
        {backToLogin}
      </>
    )
  }

  const update = (field) => (event) => {
    setForm({ ...form, [field]: event.target.value })
    setFieldErrors({ ...fieldErrors, [field]: undefined })
  }

  return (
    <>
      <AuthHeading title="Đặt mật khẩu mới" subtitle="Chọn mật khẩu mới cho tài khoản của bạn." />
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {error && (
          <Alert severity="error">
            {error.message}
            {error.code === 'INVALID_RESET_TOKEN' && <> {linkProblem}</>}
          </Alert>
        )}
        <PasswordField
          label="Mật khẩu mới"
          autoComplete="new-password"
          required
          autoFocus
          value={form.password}
          onChange={update('password')}
          error={Boolean(fieldErrors.password)}
          helperText={fieldErrors.password}
        />
        <PasswordStrength password={form.password} />
        <PasswordField
          label="Nhập lại mật khẩu mới"
          autoComplete="new-password"
          required
          value={form.confirmPassword}
          onChange={update('confirmPassword')}
          error={Boolean(fieldErrors.confirmPassword)}
          helperText={fieldErrors.confirmPassword}
        />
        <SubmitButton submitting={submitting}>Đặt lại mật khẩu</SubmitButton>
      </form>
      {backToLogin}
    </>
  )
}
