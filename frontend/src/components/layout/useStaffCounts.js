import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { analyticsApi } from '../../api/analyticsApi'
import { loanApi } from '../../api/loanApi'
import { hasRole } from '../../features/auth/roles'

// Numbers for the staff sidebar badges, the "Hôm nay" card and the staff bell, refreshed on every page change.
// Admins read the dashboard figures; librarians cannot, so they only get the hold shelf count.
// Returns null until loaded: { overdue, activeLoans, unpaidFines, holds } (missing figures are undefined).
async function loadCounts(isAdmin) {
  if (isAdmin) {
    const [summary, fines, holds] = await Promise.all([analyticsApi.summary(), analyticsApi.fines(), loanApi.holdShelf({ size: 1 })])
    return { overdue: summary.overdueLoans, activeLoans: summary.activeLoans, unpaidFines: fines.unpaidCount, holds: holds.totalElements }
  }
  const holds = await loanApi.holdShelf({ size: 1 })
  return { holds: holds.totalElements }
}

export function useStaffCounts(user) {
  const { pathname } = useLocation()
  const isAdmin = hasRole(user, 'ADMIN')
  const [counts, setCounts] = useState(null)

  useEffect(() => {
    let active = true
    // a failed refresh keeps the previous numbers: badges are hints, the pages show errors properly
    loadCounts(isAdmin).then((next) => active && setCounts(next), () => {})
    return () => {
      active = false
    }
  }, [isAdmin, pathname])

  return counts
}

// the badge of a sidebar link: { value, tone } or null
export function badgeFor(kind, counts) {
  if (!counts) return null
  if (kind === 'desk') {
    // admins see what needs chasing (overdue), librarians what waits at the desk (holds)
    if (counts.overdue !== undefined) return counts.overdue > 0 ? { value: counts.overdue, tone: 'red', label: 'quá hạn' } : null
    return counts.holds > 0 ? { value: counts.holds, tone: 'accent', label: 'đang giữ' } : null
  }
  if (kind === 'fines') return counts.unpaidFines > 0 ? { value: counts.unpaidFines, tone: 'amber', label: 'chưa xử lý' } : null
  return null
}
