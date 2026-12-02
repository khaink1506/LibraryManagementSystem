import Button from '@mui/material/Button'
import { Search } from 'lucide-react'

// search input with icon + submit button; onSubmit() runs on Enter or click
export default function SearchField({ value, onChange, onSubmit, placeholder, buttonLabel = 'Tìm' }) {
  return (
    <form
      role="search"
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-control border border-line bg-surface px-3 transition-shadow focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
        <Search size={16} className="shrink-0 text-muted" aria-hidden="true" />
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
        />
      </label>
      <Button type="submit" variant="outlined">
        {buttonLabel}
      </Button>
    </form>
  )
}
