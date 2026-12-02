import { Mail } from 'lucide-react'

// how the user signs in: a Google "G" badge when linked to Google, otherwise email + password
export function LoginType({ googleLinked, withLabel = false }) {
  const label = googleLinked ? 'Google' : 'Email'
  return (
    <span className="inline-flex items-center gap-1.5" title={label}>
      {googleLinked ? (
        <span className="flex size-5 items-center justify-center rounded-full border border-line bg-surface text-[11px] font-bold text-[#4285F4]" aria-hidden="true">
          G
        </span>
      ) : (
        <Mail size={16} className="text-muted" aria-hidden="true" />
      )}
      <span className={withLabel ? '' : 'sr-only'}>{label}</span>
    </span>
  )
}
