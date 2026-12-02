import StatusChip from '../../../components/StatusChip'
import { daysUntil } from '../format'

const DUE_SOON_DAYS = 3

// time left on an active loan: green when comfortable, amber in the last days, red once overdue
export default function DueChip({ loan }) {
  const days = daysUntil(loan.dueDate)
  if (days < 0) return <StatusChip tone="red">Quá hạn {-days} ngày</StatusChip>
  if (days === 0) return <StatusChip tone="amber">Hạn hôm nay</StatusChip>
  if (days === 1) return <StatusChip tone="amber">Mai đến hạn</StatusChip>
  if (days <= DUE_SOON_DAYS) return <StatusChip tone="amber">Còn {days} ngày</StatusChip>
  return <StatusChip tone="green">Còn {days} ngày</StatusChip>
}
