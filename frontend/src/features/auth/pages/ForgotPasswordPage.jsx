import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import { ArrowLeft, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { authApi } from '../../../api/authApi'
import { toApiError } from '../../../api/errors'
import { AuthHeading, EMAIL_PATTERN, SubmitButton } from '../components/AuthParts'

// the backend answers the same way whether or not the email has an account, so the success state never says
// which emails are registered; the email itself carries a link to /reset-password
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState(null)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [sentTo, setSentTo] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    const value = email.trim()
    if (!value) return setEmailError('Vui lòng nhập email')
    if (!EMAIL_PATTERN.test(value)) return setEmailError('Email không hợp lệ')
    setSubmitting(true)
    setError(null)
    try {
      await authApi.forgotPassword(value)
      setSentTo(value)
    } catch (raw) {
      const apiError = toApiError(raw)
      if (apiError.fieldErrors.email) setEmailError(apiError.fieldErrors.email)
      else setError(apiError.message)
    } finally {
      setSubmitting(false)
    }
  }

  const backToLogin = (
    <Link to="/login" className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
      <ArrowLeft size={16} aria-hidden="true" /> Quay lại đăng nhập
    </Link>
  )

  if (sentTo) {
    return (
      <div className="text-center" role="status">
        <span className="accent-gradient mx-auto flex size-16 items-center justify-center rounded-2xl text-white shadow-lift">
          <MailCheck size={30} aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-[28px] leading-tight font-bold tracking-[-0.02em]">Kiểm tra hộp thư</h1>
        <p className="mt-3 text-sm text-muted">
          Nếu <span className="font-semibold text-fg">{sentTo}</span> đã đăng ký, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu.
        </p>
        <p className="mt-4 rounded-control bg-surface-2 px-4 py-3 text-left text-sm text-muted">
          Link chỉ dùng được một lần và hết hạn sau 15 phút. Không thấy thư? Hãy xem thư mục Spam, hoặc gửi lại sau 1 phút.
        </p>
        <Button variant="text" className="!mt-4" onClick={() => setSentTo(null)}>
          Dùng email khác
        </Button>
        <div>{backToLogin}</div>
      </div>
    )
  }

  return (
    <>
      <AuthHeading title="Quên mật khẩu?" subtitle="Nhập email bạn đã dùng để đăng ký, chúng tôi sẽ gửi link đặt lại mật khẩu." />
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setEmailError(null)
          }}
          error={Boolean(emailError)}
          helperText={emailError}
        />
        <SubmitButton submitting={submitting}>Gửi link đặt lại</SubmitButton>
      </form>
      {backToLogin}
    </>
  )
}
