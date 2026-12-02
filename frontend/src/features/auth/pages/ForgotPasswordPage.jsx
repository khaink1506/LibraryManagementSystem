import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import { ArrowLeft, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { AuthHeading, EMAIL_PATTERN, SubmitButton } from '../components/AuthParts'

// shortcut: the backend has no reset endpoint or mail sender, so this page only validates the email and shows
// the success state with a "contact the librarian" note; call a real /auth/forgot-password once it exists
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState(null)
  const [sentTo, setSentTo] = useState(null)

  function handleSubmit(event) {
    event.preventDefault()
    const value = email.trim()
    if (!value) return setEmailError('Vui lòng nhập email')
    if (!EMAIL_PATTERN.test(value)) return setEmailError('Email không hợp lệ')
    setSentTo(value)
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
          Thư viện chưa gửi email tự động. Nếu không nhận được thư, vui lòng liên hệ thủ thư tại quầy để được đặt lại mật khẩu.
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
        <SubmitButton submitting={false}>Gửi link đặt lại</SubmitButton>
      </form>
      {backToLogin}
    </>
  )
}
