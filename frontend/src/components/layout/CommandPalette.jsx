import Dialog from '@mui/material/Dialog'
import { BookOpen, CornerDownLeft, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router'
import { bookApi } from '../../api/bookApi'
import { SHORTCUT_LABEL } from './hotkeys'
import { allLinks } from './navItems'

// accent-insensitive match, so "sach" finds "Sách"
function fold(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd')
}

export function SearchTrigger({ onClick, className = '', label = 'Tìm sách, trang...' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-10 items-center gap-2 rounded-control border border-line bg-surface px-3 text-sm text-muted transition-colors hover:border-accent/40 hover:text-fg ${className}`}
      aria-label="Mở tìm kiếm nhanh"
    >
      <Search size={16} aria-hidden="true" />
      <span className="hidden truncate sm:inline">{label}</span>
      <kbd className="ml-auto hidden rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-sans text-[11px] font-semibold sm:inline">
        {SHORTCUT_LABEL}
      </kbd>
    </button>
  )
}

export default function CommandPalette({ open, onClose }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-label="Tìm kiếm nhanh"
      slotProps={{ paper: { className: '!m-4 self-start !mt-[12vh] overflow-hidden' } }}
    >
      {/* mounted only while open, so every opening starts with an empty query */}
      {open && <PaletteBody onClose={onClose} />}
    </Dialog>
  )
}

function PaletteBody({ onClose }) {
  const user = useSelector((state) => state.auth.user)
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(false)
  const [active, setActive] = useState(0)

  const trimmed = query.trim()

  // debounced book search; a stale response is dropped by the cleanup flag
  useEffect(() => {
    if (trimmed.length < 2) return undefined
    let cancelled = false
    const timer = setTimeout(() => {
      setLoading(true)
      bookApi
        .search({ q: trimmed, size: 5 })
        .then((page) => !cancelled && setBooks(page.content))
        .catch(() => !cancelled && setBooks([]))
        .finally(() => !cancelled && setLoading(false))
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [trimmed])

  const pages = useMemo(() => {
    const needle = fold(trimmed)
    return allLinks(user).filter((link) => fold(link.label).includes(needle))
  }, [user, trimmed])

  const bookItems = trimmed.length < 2 ? [] : books
  const items = [
    ...bookItems.map((book) => ({ key: `book-${book.id}`, label: book.title, hint: book.author, to: `/books/${book.id}`, icon: BookOpen })),
    ...pages.map((link) => ({ key: `page-${link.to}`, label: link.label, to: link.to, icon: link.icon })),
  ]
  const current = Math.min(active, items.length - 1)

  function go(item) {
    onClose()
    navigate(item.to)
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((current + 1) % items.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((current - 1 + items.length) % items.length)
    } else if (event.key === 'Enter' && items[current]) {
      event.preventDefault()
      go(items[current])
    }
  }

  function renderGroup(title, offset, group) {
    if (group.length === 0) return null
    return (
      <div className="px-2 pb-2">
        <p className="px-2 pt-2 pb-1.5 text-[11px] font-semibold tracking-wider text-muted uppercase">{title}</p>
        {group.map((item, i) => {
          const index = offset + i
          const Icon = item.icon
          const selected = index === current
          return (
            <button
              key={item.key}
              id={item.key}
              type="button"
              role="option"
              aria-selected={selected}
              onMouseMove={() => setActive(index)}
              onClick={() => go(item)}
              className={`flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left text-sm transition-colors ${
                selected ? 'bg-accent/10 text-fg' : 'text-fg/90'
              }`}
            >
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg border border-line ${
                  selected ? 'bg-surface text-accent' : 'bg-surface-2 text-muted'
                }`}
              >
                <Icon size={16} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{item.label}</span>
                {item.hint && <span className="block truncate text-xs text-muted">{item.hint}</span>}
              </span>
              {selected && <CornerDownLeft size={14} className="text-muted" aria-hidden="true" />}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div className="bg-surface">
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search size={18} className="shrink-0 text-muted" aria-hidden="true" />
        <input
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
            if (e.target.value.trim().length < 2) setBooks([])
          }}
          onKeyDown={onKeyDown}
          placeholder="Tìm sách theo tên, tác giả, ISBN hoặc đi tới trang..."
          className="h-14 flex-1 bg-transparent text-[15px] text-fg outline-none placeholder:text-muted"
          role="combobox"
          aria-expanded="true"
          aria-controls="command-palette-list"
          aria-activedescendant={items[current]?.key}
          aria-label="Từ khóa tìm kiếm"
        />
        <kbd className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 text-[11px] font-semibold text-muted">Esc</kbd>
      </div>
      <div id="command-palette-list" role="listbox" className="max-h-[min(60vh,420px)] overflow-y-auto py-1">
        {loading && bookItems.length === 0 && (
          <div className="space-y-2 p-4">
            <div className="skeleton h-10" />
            <div className="skeleton h-10 w-4/5" />
          </div>
        )}
        {renderGroup('Sách', 0, bookItems)}
        {renderGroup('Trang', bookItems.length, pages)}
        {!loading && items.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted">Không tìm thấy kết quả cho “{trimmed}”.</p>
        )}
      </div>
      <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 text-xs text-muted">
        <span>
          <kbd className="font-sans font-semibold">↑↓</kbd> chọn
        </span>
        <span>
          <kbd className="font-sans font-semibold">Enter</kbd> mở
        </span>
      </div>
    </div>
  )
}
