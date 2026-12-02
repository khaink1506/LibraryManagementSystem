import Button from '@mui/material/Button'
import { useCallback, useState } from 'react'
import { bookApi } from '../../../api/bookApi'
import { useApiData } from '../../../api/useApiData'
import SearchField from '../../../components/SearchField'
import AvailabilityChip from '../../catalog/components/AvailabilityChip'
import BookCover from '../../catalog/components/BookCover'

function BookResults({ q, onLend }) {
  const load = useCallback(() => bookApi.search({ q, size: 5 }), [q])
  const { data } = useApiData(load)
  if (!data) return <div className="skeleton mt-3 h-12" aria-hidden="true" />
  if (data.content.length === 0) return <p className="mt-3 text-sm text-muted">Không tìm thấy sách.</p>
  return (
    <ul className="mt-3 flex flex-col gap-1">
      {data.content.map((book) => (
        <li key={book.id} className="flex flex-wrap items-center gap-3 rounded-control px-1.5 py-1.5 hover:bg-surface">
          <BookCover book={book} small className="aspect-[2/3] w-7 shrink-0" />
          <span className="min-w-0 flex-1 basis-32 truncate text-sm font-medium">{book.title}</span>
          <span className="flex shrink-0 items-center gap-2">
            <AvailabilityChip book={book} />
            <Button size="small" variant="contained" disabled={book.availableCopies === 0} onClick={() => onLend(book.id)}>
              Cho mượn
            </Button>
          </span>
        </li>
      ))}
    </ul>
  )
}

// lend a copy from the shelf to a reader who has no reservation for it
export default function WalkInLoan({ onLend }) {
  const [text, setText] = useState('')
  const [q, setQ] = useState(null)

  return (
    <div>
      <SearchField value={text} onChange={setText} onSubmit={() => setQ(text.trim())} placeholder="Tìm sách trên kệ để cho mượn" />
      {q && <BookResults key={q} q={q} onLend={onLend} />}
    </div>
  )
}
