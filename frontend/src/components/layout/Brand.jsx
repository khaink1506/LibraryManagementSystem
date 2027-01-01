import { Link } from 'react-router'
import LogoMark from './LogoMark'

export default function Brand({ to = '/', compact = false, onClick }) {
  return (
    <Link to={to} onClick={onClick} aria-label={compact ? 'KHK Library' : undefined} className="flex shrink-0 items-center gap-2.5 max-[390px]:gap-1.5 rounded-control text-fg no-underline">
      <span className="accent-gradient flex size-9 items-center justify-center rounded-[10px] text-white shadow-soft">
        <LogoMark />
      </span>
      {!compact && <span className="text-[17px] font-bold tracking-tight whitespace-nowrap max-[390px]:text-[15px]">KHK Library</span>}
    </Link>
  )
}
