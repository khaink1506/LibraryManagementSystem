// tone: green (ok/returned), amber (waiting/due soon), red (overdue/blocked), sky (info), neutral (closed)
export default function StatusChip({ tone = 'sky', children }) {
  return <span className={`chip chip-${tone} whitespace-nowrap`}>{children}</span>
}
