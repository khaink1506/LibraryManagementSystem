import Alert from '@mui/material/Alert'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import TextField from '@mui/material/TextField'
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Navigate, useLocation } from 'react-router'
import { login } from '../authSlice'
import { AuthHeading, EMAIL_PATTERN, GoogleButton, OrDivider, SubmitButton } from '../components/AuthParts'
import PasswordField from '../components/PasswordField'

function validate({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = 'Vui lòng nhập email'
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Email không hợp lệ'
  if (!password) errors.password = 'Vui lòng nhập mật khẩu'
  return errors
}

export default function LoginPage() {
  const dispatch = useDispatch()
  const location = useLocation()
  const user = useSelector((state) => state.auth.user)
  const [form, setForm] = useState({ email: '', password: '', rememberMe: true })
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // redirect is driven by state: as soon as login stores the user, this sends them back where they came from
  if (user) return <Navigate to={location.state?.from ?? '/'} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    const errors = validate(form)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    try {
      await dispatch(login(form)).unwrap()
    } catch (apiError) {
      setFieldErrors(apiError.fieldErrors)
      setError(apiError)
      setSubmitting(false)
    }
  }

  const update = (field) => (event) => {
    setForm({ ...form, [field]: event.target.value })
    setFieldErrors({ ...fieldErrors, [field]: undefined })
  }

  return (
    <>
      <AuthHeading title="Chào mừng trở lại" subtitle="Đăng nhập để đặt mượn và theo dõi sách của bạn." />

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {error && Object.keys(error.fieldErrors).length === 0 && <Alert severity="error">{error.message}</Alert>}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={update('email')}
          error={Boolean(fieldErrors.email)}
          helperText={fieldErrors.email}
        />
        <PasswordField
          label="Mật khẩu"
          autoComplete="current-password"
          required
          value={form.password}
          onChange={update('password')}
          error={Boolean(fieldErrors.password)}
          helperText={fieldErrors.password}
        />
        <div className="-my-1 flex items-center justify-between">
          <FormControlLabel
            control={<Checkbox size="small" checked={form.rememberMe} onChange={(e) => setForm({ ...form, rememberMe: e.target.checked })} />}
            label={<span className="text-sm">Ghi nhớ đăng nhập</span>}
          />
          <Link to="/forgot-password" className="text-sm font-semibold text-accent hover:underline">
            Quên mật khẩu?
          </Link>
        </div>
        <SubmitButton submitting={submitting}>{submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</SubmitButton>
      </form>

      <OrDivider />
      <GoogleButton />

      <p className="mt-8 text-center text-sm text-muted">
        Chưa có tài khoản?{' '}
        <Link to="/register" className="font-semibold text-accent hover:underline">
          Đăng ký miễn phí
        </Link>
      </p>
    </>
  )
}
