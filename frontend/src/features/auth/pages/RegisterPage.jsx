import Alert from '@mui/material/Alert'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormHelperText from '@mui/material/FormHelperText'
import TextField from '@mui/material/TextField'
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Navigate } from 'react-router'
import { authApi } from '../../../api/authApi'
import { toApiError } from '../../../api/errors'
import { login } from '../authSlice'
import { AuthHeading, EMAIL_PATTERN, GoogleButton, OrDivider, SubmitButton } from '../components/AuthParts'
import PasswordField from '../components/PasswordField'
import PasswordStrength from '../components/PasswordStrength'

// same rule as the backend: 0xxxxxxxxx or +84xxxxxxxxx, spaces/dots/dashes ignored
const PHONE_PATTERN = /^(0|\+84)\d{9}$/
const cleanPhone = (phone) => phone.replace(/[\s.-]/g, '')

function validate(form) {
  const errors = {}
  if (!form.fullName.trim()) errors.fullName = 'Vui lòng nhập họ tên'
  if (!form.email.trim()) errors.email = 'Vui lòng nhập email'
  else if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = 'Email không hợp lệ'
  if (form.phone.trim() && !PHONE_PATTERN.test(cleanPhone(form.phone))) errors.phone = 'Số điện thoại không hợp lệ (VD: 0901234567)'
  if (form.password.length < 8) errors.password = 'Mật khẩu phải có ít nhất 8 ký tự'
  if (form.confirmPassword !== form.password) errors.confirmPassword = 'Mật khẩu nhập lại không khớp'
  if (!form.acceptTerms) errors.acceptTerms = 'Bạn cần đồng ý với điều khoản để tiếp tục'
  return errors
}

const EMPTY_FORM = { fullName: '', email: '', phone: '', password: '', confirmPassword: '', acceptTerms: false }

export default function RegisterPage() {
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)
  const [form, setForm] = useState(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    const errors = validate(form)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    const { fullName, email, phone, password } = form
    try {
      await authApi.register({ fullName, email, password, phone: cleanPhone(phone) })
      // sign straight in so the new member does not have to retype the same credentials
      await dispatch(login({ email, password })).unwrap()
    } catch (raw) {
      const apiError = raw.fieldErrors ? raw : toApiError(raw)
      // the backend reports the 72-byte BCrypt limit under its own property name
      const { passwordWithinBcryptLimit, ...rest } = apiError.fieldErrors
      setFieldErrors(passwordWithinBcryptLimit ? { ...rest, password: passwordWithinBcryptLimit } : rest)
      setError(apiError)
      setSubmitting(false)
    }
  }

  const update = (field) => (event) => {
    setForm({ ...form, [field]: event.target.value })
    setFieldErrors({ ...fieldErrors, [field]: undefined })
  }

  const fieldProps = (field) => ({
    value: form[field],
    onChange: update(field),
    error: Boolean(fieldErrors[field]),
    helperText: fieldErrors[field],
  })

  return (
    <>
      <AuthHeading title="Tạo tài khoản" subtitle="Miễn phí, bắt đầu ngay với gói thành viên cơ bản." />

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {error && Object.keys(error.fieldErrors).length === 0 && <Alert severity="error">{error.message}</Alert>}
        <TextField label="Họ tên" autoComplete="name" required {...fieldProps('fullName')} />
        <TextField label="Email" type="email" autoComplete="email" required {...fieldProps('email')} />
        <TextField
          label="Số điện thoại"
          type="tel"
          autoComplete="tel"
          {...fieldProps('phone')}
          helperText={fieldErrors.phone ?? 'Không bắt buộc'}
        />
        <PasswordField label="Mật khẩu" autoComplete="new-password" required {...fieldProps('password')} />
        <PasswordStrength password={form.password} />
        <PasswordField label="Nhập lại mật khẩu" autoComplete="new-password" required {...fieldProps('confirmPassword')} />

        <div>
          <FormControlLabel
            control={
              <Checkbox
                size="small"
                checked={form.acceptTerms}
                onChange={(e) => {
                  setForm({ ...form, acceptTerms: e.target.checked })
                  setFieldErrors({ ...fieldErrors, acceptTerms: undefined })
                }}
              />
            }
            label={<span className="text-sm">Tôi đồng ý với điều khoản sử dụng và quy định mượn sách của thư viện</span>}
          />
          {fieldErrors.acceptTerms && <FormHelperText error>{fieldErrors.acceptTerms}</FormHelperText>}
        </div>

        <SubmitButton submitting={submitting}>{submitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}</SubmitButton>
      </form>

      <OrDivider />
      <GoogleButton />

      <p className="mt-8 text-center text-sm text-muted">
        Đã có tài khoản?{' '}
        <Link to="/login" className="font-semibold text-accent hover:underline">
          Đăng nhập
        </Link>
      </p>
    </>
  )
}
