// due dates are calendar days ("2026-11-11"); formatting them through Date would shift them by the time zone
export const formatDay = (isoDate) => isoDate.split('-').reverse().join('/')

// whole days from today (local) to a calendar day; negative when it is in the past
export function daysUntil(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((new Date(year, month - 1, day) - today) / 86_400_000)
}

const localDay = (isoDate) => {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day)
}

// calendar day `days` after an ISO day, as an ISO day (no time-zone shift)
export function addDays(isoDate, days) {
  const date = localDay(isoDate)
  date.setDate(date.getDate() + days)
  return date.toLocaleDateString('en-CA')
}

// whole days a returned loan was late (0 when on time); returnedAt is an instant, read in the browser's zone
export function daysLate(dueDate, returnedAt) {
  const returned = new Date(returnedAt)
  returned.setHours(0, 0, 0, 0)
  return Math.max(0, Math.round((returned - localDay(dueDate)) / 86_400_000))
}
