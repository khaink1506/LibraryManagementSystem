// helpers for the desk loan list and its dialogs

// yyyy-mm-dd in the browser's calendar (the library and its staff share a time zone)
export const isoDay = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

// a yyyy-mm-dd due date as a local date (new Date('2026-12-02') would be UTC midnight)
const localDate = (day) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const formatDay = (day) => localDate(day).toLocaleDateString('vi-VN')

export const addDays = (day, days) => {
  const date = localDate(day)
  date.setDate(date.getDate() + days)
  return isoDay(date)
}

// whole days from `from` to `to` (both yyyy-mm-dd); negative when `to` is earlier
export const daysBetween = (from, to) => Math.round((localDate(to) - localDate(from)) / 86_400_000)

export const RETURN_CONDITIONS = {
  GOOD: { label: 'Tốt', tone: 'green' },
  DAMAGED: { label: 'Hư hỏng', tone: 'amber' },
  LOST: { label: 'Mất', tone: 'red' },
}

// { tone, label } of the status chip for a LoanResponse
export function loanStatus(loan, today = isoDay(new Date())) {
  if (loan.status === 'RETURNED') {
    const condition = RETURN_CONDITIONS[loan.returnCondition]
    return loan.returnCondition && loan.returnCondition !== 'GOOD'
      ? { tone: condition.tone, label: `Đã trả · ${condition.label}` }
      : { tone: 'green', label: 'Đã trả' }
  }
  const left = daysBetween(today, loan.dueDate)
  if (left < 0) return { tone: 'red', label: `Quá hạn ${-left} ngày` }
  if (left <= 2) return { tone: 'amber', label: left === 0 ? 'Hạn hôm nay' : `Còn ${left} ngày` }
  return { tone: 'sky', label: 'Đang mượn' }
}
