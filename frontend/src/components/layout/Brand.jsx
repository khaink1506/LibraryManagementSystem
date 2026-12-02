import { Library } from 'lucide-react'
import { Link } from 'react-router'

export default function Brand({ to = '/', compact = false, onClick }) {
  return (
    <Link to={to} onClick={onClick} className="flex shrink-0 items-center gap-2.5 rounded-control text-fg no-underline">
      <span className="accent-gradient flex size-9 items-center justify-center rounded-[10px] text-white shadow-soft">
        <Library size={18} strokeWidth={2.25} aria-hidden="true" />
      </span>
      {!compact && <span className="text-[17px] font-bold tracking-tight">Thư viện</span>}
    </Link>
  )
}
