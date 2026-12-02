// empty-state drawing: a stack of books next to a clock, coloured from the theme tokens (works in light and dark)
export default function ReservationIllustration() {
  return (
    <svg viewBox="0 0 220 160" width="220" height="160" aria-hidden="true">
      <defs>
        <linearGradient id="res-accent" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="var(--accent-2)" />
        </linearGradient>
      </defs>
      {/* soft floor shadow */}
      <ellipse cx="110" cy="142" rx="86" ry="9" fill="var(--line)" />
      {/* book stack */}
      <rect x="34" y="112" width="104" height="22" rx="5" fill="url(#res-accent)" />
      <rect x="40" y="117" width="6" height="12" rx="2" fill="white" opacity="0.35" />
      <rect x="44" y="90" width="90" height="22" rx="5" fill="var(--surface-2)" stroke="var(--line)" strokeWidth="2" />
      <rect x="52" y="97" width="44" height="4" rx="2" fill="var(--muted)" opacity="0.5" />
      <rect x="38" y="68" width="96" height="22" rx="5" fill="var(--accent-2)" opacity="0.75" />
      <rect x="46" y="75" width="36" height="4" rx="2" fill="white" opacity="0.6" />
      {/* bookmark ribbon */}
      <path d="M118 68 v-14 l6 5 l6 -5 v14 z" fill="#f04438" />
      {/* clock */}
      <circle cx="170" cy="92" r="30" fill="var(--surface)" stroke="url(#res-accent)" strokeWidth="5" />
      <circle cx="170" cy="92" r="3" fill="var(--fg)" />
      <path d="M170 92 V74 M170 92 l11 7" stroke="var(--fg)" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      {/* sparkles */}
      <path d="M58 40 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z" fill="var(--accent)" opacity="0.7" />
      <circle cx="196" cy="48" r="4" fill="var(--accent-2)" opacity="0.6" />
      <circle cx="24" cy="96" r="3" fill="var(--accent)" opacity="0.5" />
    </svg>
  )
}
