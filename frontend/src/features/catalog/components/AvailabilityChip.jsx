import StatusChip from '../../../components/StatusChip'

export default function AvailabilityChip({ book }) {
  return book.availableCopies > 0 ? (
    <StatusChip tone="green">
      Còn {book.availableCopies}/{book.totalCopies}
    </StatusChip>
  ) : (
    <StatusChip tone="red">Hết sách</StatusChip>
  )
}
