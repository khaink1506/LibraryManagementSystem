import { Check } from 'lucide-react'
import { useCallback, useState } from 'react'
import { loanApi } from '../../../api/loanApi'
import { useApiData } from '../../../api/useApiData'
import Avatar from '../../../components/Avatar'
import SearchField from '../../../components/SearchField'
import { ErrorState } from '../../../components/StatusStates'

function Results({ q, selectedId, onSelect }) {
  const load = useCallback(() => loanApi.searchMembers({ q, size: 10 }), [q])
  const { data, error } = useApiData(load)
  if (error) return <ErrorState message={error.message} />
  if (!data) {
    return (
      <div className="mt-3 flex flex-col gap-2" aria-hidden="true">
        <div className="skeleton h-12" />
        <div className="skeleton h-12" />
      </div>
    )
  }
  if (data.content.length === 0) return <p className="mt-4 text-center text-sm text-muted">Không tìm thấy bạn đọc.</p>
  return (
    <ul className="mt-3 flex flex-col gap-1">
      {data.content.map((user) => {
        const selected = user.id === selectedId
        return (
          <li key={user.id}>
            <button
              type="button"
              onClick={() => onSelect(user.id)}
              aria-pressed={selected}
              className={`flex w-full items-center gap-3 rounded-control px-2.5 py-2 text-left transition-colors ${
                selected ? 'bg-accent/10' : 'hover:bg-surface-2'
              }`}
            >
              <Avatar name={user.fullName} size={32} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{user.fullName}</span>
                <span className="block truncate text-xs text-muted">{user.email}</span>
              </span>
              {selected && <Check size={16} className="text-accent" aria-hidden="true" />}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export default function MemberSearch({ selectedId, onSelect }) {
  const [text, setText] = useState('')
  const [q, setQ] = useState(null)

  return (
    <div>
      <SearchField value={text} onChange={setText} onSubmit={() => setQ(text.trim())} placeholder="Email hoặc tên bạn đọc" />
      {/* keyed on the query, so each search mounts fresh results */}
      {q !== null && <Results key={q} q={q} selectedId={selectedId} onSelect={onSelect} />}
    </div>
  )
}
