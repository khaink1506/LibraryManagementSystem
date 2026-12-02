import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import MenuItem from '@mui/material/MenuItem'
import Pagination from '@mui/material/Pagination'
import TextField from '@mui/material/TextField'
import { ChevronRight, LayoutGrid, List, SearchX, SlidersHorizontal, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useCallback, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useSearchParams } from 'react-router'
import { bookApi } from '../../../api/bookApi'
import { genreApi } from '../../../api/genreApi'
import { useApiData } from '../../../api/useApiData'
import SearchField from '../../../components/SearchField'
import Segmented from '../../../components/Segmented'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { listVariants } from '../../../lib/motion'
import { hasRole } from '../../auth/roles'
import { loadReader, noReader } from '../../reservations/readerStatus'
import { AVAILABILITY, DEFAULT_SORT, RATINGS, SORTS, countFilters, draftFromParams, paramsWithDraft, searchParamsFor } from '../catalogFilters'
import BookCard, { BookGridSkeleton } from '../components/BookCard'
import BookListItem from '../components/BookListItem'
import FilterPanel from '../components/filters/FilterPanel'

const PAGE_SIZE = 12
const GRID = 'grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 xl:grid-cols-4'
const VIEW_KEY = 'catalog-view'

// grid or list, remembered per browser; storage can be blocked (private mode), so every access is guarded
function readView() {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'
  } catch {
    return 'grid'
  }
}

function genreNames(nodes, names = {}) {
  for (const node of nodes) {
    names[node.id] = node.name
    genreNames(node.children, names)
  }
  return names
}

function ListSkeleton() {
  return (
    <ul className="flex flex-col gap-4" aria-hidden="true">
      {Array.from({ length: 4 }, (_, i) => (
        <li key={i} className="card flex gap-5 p-4">
          <div className="skeleton aspect-[2/3] w-20 shrink-0 sm:w-24" />
          <div className="flex-1 space-y-2.5">
            <div className="skeleton h-5 w-2/3" />
            <div className="skeleton h-4 w-1/3" />
            <div className="skeleton h-10 w-full" />
          </div>
        </li>
      ))}
    </ul>
  )
}

function FilterChip({ label, onRemove }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 py-1 pr-2 pl-3 text-sm font-medium text-accent transition-colors hover:bg-accent/15"
      aria-label={`Bỏ bộ lọc ${label}`}
    >
      {label} <X size={14} aria-hidden="true" />
    </button>
  )
}

export default function CatalogPage() {
  // the URL holds the applied filters, the search text, sort and page
  const [params, setParams] = useSearchParams()
  const query = params.toString()
  const user = useSelector((state) => state.auth.user)
  const isReader = hasRole(user, 'MEMBER')

  const [view, setView] = useState(readView)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [searchText, setSearchText] = useState(params.get('q') ?? '')
  // unapplied sidebar edits; dropped as soon as the URL changes (chip removed, Back pressed...)
  const [edit, setEdit] = useState(null)
  const draft = edit?.forQuery === query ? edit.draft : draftFromParams(params)
  const setDraft = (next) => setEdit({ forQuery: query, draft: next })

  const loadBooks = useCallback(() => bookApi.search(searchParamsFor(new URLSearchParams(query), PAGE_SIZE)), [query])
  const books = useApiData(loadBooks)
  const genres = useApiData(genreApi.tree)
  const yearRange = useApiData(bookApi.yearRange)
  // the borrow buttons only exist in list view
  const reader = useApiData(isReader && view === 'list' ? loadReader : noReader)

  function changeView(next) {
    setView(next)
    try {
      localStorage.setItem(VIEW_KEY, next)
    } catch {
      // not remembered, still switched
    }
  }

  function update(changes) {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  function apply(nextDraft) {
    setParams(paramsWithDraft(params, nextDraft))
    setSheetOpen(false)
  }

  const empty = { genreIds: [], authors: [], availability: '', minRating: '', yearFrom: null, yearTo: null }
  function clearAll() {
    setSearchText('')
    const next = paramsWithDraft(params, empty)
    next.delete('q')
    setParams(next)
    setSheetOpen(false)
  }

  // chips for what is applied (the URL), each removing just itself
  const applied = draftFromParams(params)
  const names = genres.data ? genreNames(genres.data) : {}
  const chips = [
    ...(params.get('q')
      ? [
          {
            key: 'q',
            label: `“${params.get('q')}”`,
            remove: () => {
              setSearchText('')
              update({ q: '' })
            },
          },
        ]
      : []),
    ...applied.genreIds.map((id) => ({
      key: `g${id}`,
      label: names[id] ?? 'Thể loại',
      remove: () => apply({ ...applied, genreIds: applied.genreIds.filter((g) => g !== id) }),
    })),
    ...applied.authors.map((author) => ({
      key: `a${author}`,
      label: author,
      remove: () => apply({ ...applied, authors: applied.authors.filter((a) => a !== author) }),
    })),
    ...(applied.availability
      ? [{ key: 'av', label: AVAILABILITY.find((o) => o.value === applied.availability)?.label, remove: () => apply({ ...applied, availability: '' }) }]
      : []),
    ...(applied.minRating
      ? [{ key: 'r', label: RATINGS.find((o) => o.value === applied.minRating)?.label, remove: () => apply({ ...applied, minRating: '' }) }]
      : []),
    ...(applied.yearFrom != null || applied.yearTo != null
      ? [
          {
            key: 'y',
            label: `Năm ${applied.yearFrom ?? yearRange.data?.min ?? '…'}–${applied.yearTo ?? yearRange.data?.max ?? '…'}`,
            remove: () => apply({ ...applied, yearFrom: null, yearTo: null }),
          },
        ]
      : []),
  ]

  const panel = (
    <FilterPanel
      key={query}
      draft={draft}
      onChange={setDraft}
      tree={genres.data}
      yearRange={yearRange.data}
      onApply={() => apply(draft)}
      onClear={clearAll}
    />
  )

  return (
    <div>
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted">
        <Link to="/" className="hover:text-fg">
          Trang chủ
        </Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span className="text-fg" aria-current="page">
          Kho sách
        </span>
      </nav>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] leading-tight font-bold tracking-[-0.02em] sm:text-[30px]">Kho sách</h1>
          <p className="tabular mt-1 text-muted">{books.data ? `${books.data.totalElements.toLocaleString('vi-VN')} cuốn` : ' '}</p>
        </div>
        <div className="w-full sm:w-80">
          <SearchField
            value={searchText}
            onChange={setSearchText}
            onSubmit={() => update({ q: searchText.trim() })}
            placeholder="Tên sách, tác giả hoặc ISBN..."
          />
        </div>
      </div>

      <div className="mt-6 lg:grid lg:grid-cols-[280px_1fr] lg:gap-8">
        <aside className="hidden lg:block" aria-label="Bộ lọc">
          <div className="card sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto p-5">{panel}</div>
        </aside>

        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Button
              variant="outlined"
              className="lg:!hidden"
              startIcon={<SlidersHorizontal size={16} />}
              onClick={() => setSheetOpen(true)}
            >
              Bộ lọc{countFilters(applied) > 0 && ` (${countFilters(applied)})`}
            </Button>
            <TextField
              select
              size="small"
              label="Sắp xếp"
              className="ml-auto min-w-44"
              value={params.get('sort') ?? DEFAULT_SORT}
              onChange={(event) => update({ sort: event.target.value === DEFAULT_SORT ? '' : event.target.value })}
            >
              {SORTS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
            <Segmented
              id="catalog-view"
              label="Kiểu hiển thị"
              value={view}
              onChange={changeView}
              options={[
                {
                  value: 'grid',
                  label: (
                    <>
                      <LayoutGrid size={16} className="inline" aria-hidden="true" />
                      <span className="sr-only">Dạng lưới</span>
                    </>
                  ),
                },
                {
                  value: 'list',
                  label: (
                    <>
                      <List size={16} className="inline" aria-hidden="true" />
                      <span className="sr-only">Dạng danh sách</span>
                    </>
                  ),
                },
              ]}
            />
          </div>

          {chips.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <FilterChip key={chip.key} label={chip.label} onRemove={chip.remove} />
              ))}
              <button type="button" onClick={clearAll} className="ml-1 text-sm font-semibold text-muted hover:text-fg">
                Xóa tất cả
              </button>
            </div>
          )}

          {books.loading && (view === 'grid' ? <BookGridSkeleton count={PAGE_SIZE} className={GRID} /> : <ListSkeleton />)}
          {books.error && <ErrorState message={books.error.message} onRetry={books.reload} />}
          {books.data &&
            !books.loading &&
            (books.data.content.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="Không có sách phù hợp với bộ lọc"
                message="Thử bỏ bớt bộ lọc hoặc dùng từ khóa khác."
                action={
                  chips.length > 0 && (
                    <Button variant="outlined" onClick={clearAll}>
                      Xóa bộ lọc
                    </Button>
                  )
                }
              />
            ) : (
              <motion.ul
                key={`${query}-${view}`}
                variants={listVariants}
                initial="hidden"
                animate="show"
                className={view === 'grid' ? GRID : 'flex flex-col gap-4'}
              >
                {books.data.content.map((book) =>
                  view === 'grid' ? (
                    <BookCard key={book.id} book={book} />
                  ) : (
                    <BookListItem
                      key={book.id}
                      book={book}
                      reader={isReader ? reader.data : undefined}
                      onBorrowed={() => {
                        reader.reload()
                        books.reload()
                      }}
                    />
                  ),
                )}
              </motion.ul>
            ))}
          {books.data?.totalPages > 1 && (
            <div className="mt-12 flex justify-center">
              <Pagination
                shape="rounded"
                count={books.data.totalPages}
                page={books.data.page + 1}
                onChange={(_, page) => {
                  update({ page: String(page - 1) })
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* phones and tablets: the same panel in a bottom sheet */}
      <Drawer
        anchor="bottom"
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        slotProps={{ paper: { className: '!rounded-t-[20px] !rounded-b-none max-h-[85vh]' } }}
      >
        <div className="relative flex items-center justify-between border-b border-line bg-surface px-5 pt-4 pb-3">
          {/* grab handle, decoration only */}
          <span className="absolute top-1.5 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-line" aria-hidden="true" />
          <h2 className="font-semibold">Bộ lọc</h2>
          <button type="button" onClick={() => setSheetOpen(false)} className="rounded-control p-2 text-muted hover:text-fg" aria-label="Đóng bộ lọc">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 pt-5 pb-[calc(20px+env(safe-area-inset-bottom))]">{panel}</div>
      </Drawer>
    </div>
  )
}
