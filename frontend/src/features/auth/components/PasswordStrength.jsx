// 4-step strength bar under a new-password field (sign-up, change password)
const STRENGTH = [
  { label: 'Rất yếu', color: 'bg-[#d92d20]' },
  { label: 'Yếu', color: 'bg-[#d92d20]' },
  { label: 'Trung bình', color: 'bg-[#f79009]' },
  { label: 'Khá', color: 'bg-[#0086c9]' },
  { label: 'Mạnh', color: 'bg-[#079455]' },
]

// 0..4: one point each for length >= 8, length >= 12, upper+lower case, a digit and a symbol (capped at 4)
function passwordScore(password) {
  if (!password) return 0
  const points = [
    password.length >= 8,
    password.length >= 12,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length
  return Math.min(points, 4)
}

export default function PasswordStrength({ password }) {
  if (!password) return null
  const score = passwordScore(password)
  return (
    <div className="-mt-2">
      <div className="flex gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <span key={step} className={`h-1.5 flex-1 rounded-full transition-colors ${step <= score ? STRENGTH[score].color : 'bg-line'}`} />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-muted">
        Độ mạnh: <span className="font-semibold text-fg">{STRENGTH[score].label}</span>
      </p>
    </div>
  )
}
