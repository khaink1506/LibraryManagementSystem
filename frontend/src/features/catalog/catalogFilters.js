// Catalog filters live in the URL (shareable, Back works). The sidebar edits a draft and writes it on "Áp dụng".

export const SORTS = [
  { value: 'createdAt,desc', label: 'Mới nhất' },
  { value: 'title,asc', label: 'Tên A–Z' },
  { value: 'loanCount,desc', label: 'Phổ biến nhất' },
  { value: 'avgRating,desc', label: 'Điểm cao nhất' },
]
export const DEFAULT_SORT = SORTS[0].value

export const AVAILABILITY = [
  { value: '', label: 'Tất cả' },
  { value: 'AVAILABLE', label: 'Còn sách' },
  { value: 'OUT_OF_STOCK', label: 'Đang hết (đặt trước để xếp hàng)' },
]

export const RATINGS = [
  { value: '', label: 'Tất cả' },
  { value: '4', label: 'Từ 4★ trở lên' },
  { value: '3', label: 'Từ 3★ trở lên' },
]

// the filter keys the sidebar owns; q, sort and page are kept as they are
const FILTER_KEYS = ['genreId', 'author', 'availability', 'minRating', 'yearFrom', 'yearTo']

export function draftFromParams(params) {
  return {
    genreIds: params.getAll('genreId').map(Number),
    authors: params.getAll('author'),
    availability: params.get('availability') ?? '',
    minRating: params.get('minRating') ?? '',
    yearFrom: params.get('yearFrom') ? Number(params.get('yearFrom')) : null,
    yearTo: params.get('yearTo') ? Number(params.get('yearTo')) : null,
  }
}

// new URL params: the draft replaces the sidebar filters, the page goes back to the first one
export function paramsWithDraft(params, draft) {
  const next = new URLSearchParams(params)
  FILTER_KEYS.forEach((key) => next.delete(key))
  next.delete('page')
  draft.genreIds.forEach((id) => next.append('genreId', String(id)))
  draft.authors.forEach((author) => next.append('author', author))
  if (draft.availability) next.set('availability', draft.availability)
  if (draft.minRating) next.set('minRating', draft.minRating)
  if (draft.yearFrom != null) next.set('yearFrom', String(draft.yearFrom))
  if (draft.yearTo != null) next.set('yearTo', String(draft.yearTo))
  return next
}

export function countFilters(draft) {
  return (
    draft.genreIds.length +
    draft.authors.length +
    (draft.availability ? 1 : 0) +
    (draft.minRating ? 1 : 0) +
    (draft.yearFrom != null || draft.yearTo != null ? 1 : 0)
  )
}

// API params for /api/books from the URL
export function searchParamsFor(params, pageSize) {
  const draft = draftFromParams(params)
  return {
    q: params.get('q') || undefined,
    genreId: draft.genreIds,
    author: draft.authors,
    availability: draft.availability || undefined,
    minRating: draft.minRating || undefined,
    yearFrom: draft.yearFrom ?? undefined,
    yearTo: draft.yearTo ?? undefined,
    sort: params.get('sort') ?? DEFAULT_SORT,
    page: params.get('page') ?? 0,
    size: pageSize,
  }
}
