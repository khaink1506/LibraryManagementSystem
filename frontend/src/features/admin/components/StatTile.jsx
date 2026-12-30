import { Link } from 'react-router'

// with `to` the whole tile is a link
export default function StatTile({ icon: Icon, tint, label, value, hint, to }) {
  const Tile = to ? Link : 'div'
  return (
    <Tile to={to} className={`card flex items-center gap-4 p-5 ${to ? 'transition-colors hover:bg-surface-2' : ''}`}>
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${tint}`}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-muted">{label}</p>
        <p className="tabular text-2xl leading-tight font-extrabold tracking-[-0.02em]">{value}</p>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
    </Tile>
  )
}
