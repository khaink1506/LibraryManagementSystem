import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import ListItemIcon from '@mui/material/ListItemIcon'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import TablePagination from '@mui/material/TablePagination'
import TextField from '@mui/material/TextField'
import { BookOpen, Boxes, Download, Eye, EyeOff, MoreVertical, PanelRightOpen, Pencil, Plus, X } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router'
import { bookApi } from '../../../api/bookApi'
import { toApiError } from '../../../api/errors'
import { genreApi } from '../../../api/genreApi'
import { useApiData } from '../../../api/useApiData'
import DataTable, { TableSkeleton } from '../../../components/DataTable'
import PageHeader from '../../../components/PageHeader'
import SearchField from '../../../components/SearchField'
import StatusChip from '../../../components/StatusChip'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { toast } from '../../../lib/toast'
import BookCover from '../../catalog/components/BookCover'
import { flattenGenres } from '../../catalog/genreOptions'
import BookDetailDrawer from '../components/BookDetailDrawer'
import BookFormDialog from '../components/BookFormDialog'
import InventoryDialog from '../components/InventoryDialog'

const PAGE_SIZES = [10, 20, 50]
const formatDate = (instant) => new Date(instant).toLocaleDateString('vi-VN')

// URL params -> API params (the URL holds the filters, so Back and shared links work)
function apiParams(params) {
  return {
    q: params.get('q') || undefined,
    genreId: params.get('genreId') || undefined,
    availability: params.get('availability') || undefined,
    status: params.get('status') || 'ALL',
    page: params.get('page') ?? 0,
    size: params.get('size') ?? PAGE_SIZES[0],
  }
}

function StockCell({ book }) {
  const ratio = book.totalCopies > 0 ? book.availableCopies / book.totalCopies : 0
  const empty = book.availableCopies === 0
  return (
    <div className="inline-flex flex-col items-end gap-1">
      <span className={`tabular font-semibold ${empty ? 'text-[#d92d20] dark:text-[#f97066]' : ''}`}>{book.availableCopies}</span>
      <span className="h-1 w-14 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <span className={`block h-full rounded-full ${empty ? 'bg-[#d92d20]' : 'accent-gradient'}`} style={{ width: `${empty ? 100 : ratio * 100}%` }} />
      </span>
    </div>
  )
}

// why a book cannot be hidden yet, from the counts the table already has (the server also checks the waiting queue)
const hideBlocker = (book) =>
  book.borrowedCopies > 0 || book.onHoldCopies > 0
    ? [book.borrowedCopies > 0 && `${book.borrowedCopies} bản đang được mượn`, book.onHoldCopies > 0 && `${book.onHoldCopies} bản đang giữ cho bạn đọc`]
        .filter(Boolean)
        .join(', ')
    : null

// hides one or many books; blocked ones are listed and skipped, the rest are hidden one by one
function HideDialog({ books, onClose, onDone }) {
  const [running, setRunning] = useState(false)
  const blocked = books.filter(hideBlocker)
  const hideable = books.filter((book) => !hideBlocker(book))

  async function hide() {
    setRunning(true)
    const failures = []
    for (const book of hideable) {
      try {
        await bookApi.hide(book.id)
      } catch (apiError) {
        failures.push(`“${book.title}”: ${toApiError(apiError).message}`)
      }
    }
    const hidden = hideable.length - failures.length
    if (hidden > 0) toast.success(`Đã ẩn ${hidden} cuốn.`)
    failures.forEach((message) => toast.error(message))
    onDone()
  }

  return (
    <Dialog open onClose={running ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{books.length === 1 ? `Ẩn “${books[0].title}”?` : `Ẩn ${books.length} cuốn sách?`}</DialogTitle>
      <DialogContent className="flex flex-col gap-3 text-sm">
        <p className="text-muted">Sách ẩn không còn trong kho sách của bạn đọc. Lịch sử mượn và đánh giá vẫn được giữ, và bạn có thể hiện lại bất cứ lúc nào.</p>
        {blocked.length > 0 && (
          <Alert severity="warning">
            <p className="font-semibold">{blocked.length === books.length ? 'Chưa ẩn được:' : `Bỏ qua ${blocked.length} cuốn chưa ẩn được:`}</p>
            <ul className="mt-1 list-disc pl-4">
              {blocked.map((book) => (
                <li key={book.id}>
                  “{book.title}”: {hideBlocker(book)}
                </li>
              ))}
            </ul>
          </Alert>
        )}
        <p className="text-xs text-muted">Sách đang có bạn đọc xếp hàng chờ cũng không ẩn được; hệ thống sẽ báo lại nếu gặp.</p>
      </DialogContent>
      <DialogActions className="!px-6 !pb-5">
        <Button onClick={onClose} disabled={running}>
          Hủy
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={hide}
          disabled={running || hideable.length === 0}
          startIcon={running ? <CircularProgress size={16} color="inherit" /> : <EyeOff size={16} />}
        >
          {hideable.length > 1 ? `Ẩn ${hideable.length} cuốn` : 'Ẩn sách'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default function AdminBooksPage() {
  const [params, setParams] = useSearchParams()
  const query = params.toString()
  const [searchText, setSearchText] = useState(params.get('q') ?? '')
  const loadBooks = useCallback(() => bookApi.adminSearch(apiParams(new URLSearchParams(query))), [query])
  const books = useApiData(loadBooks)
  const genres = useApiData(genreApi.tree)
  const [selected, setSelected] = useState(() => new Set())
  const [menu, setMenu] = useState(null) // { anchor, row }
  const [detail, setDetail] = useState(null) // AdminBookRow
  const [hiding, setHiding] = useState(null) // AdminBookRow[]
  const [exporting, setExporting] = useState(false)
  // { kind: 'create' } | { kind: 'edit', book } | { kind: 'inventory', book }; book is the full BookResponse
  const [dialog, setDialog] = useState(null)

  // closes any dialog, including the one opened by ?new=1 (the parameter is dropped so it does not reopen)
  function closeDialog() {
    setDialog(null)
    if (params.get('new')) {
      const next = new URLSearchParams(params)
      next.delete('new')
      setParams(next, { replace: true })
    }
  }
  const done = (message) => {
    closeDialog()
    toast.success(message)
    books.reload()
  }
  const failed = (apiError) => toast.error(toApiError(apiError).message)

  // filters change: back to the first page, selection cleared (the rows it pointed at may be gone)
  function updateFilters(changes) {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
    setSelected(new Set())
  }

  // the list only carries summaries; edit/stock dialogs need the full record (genres...)
  async function open(kind, id) {
    try {
      setDialog({ kind, book: await bookApi.adminGet(id) })
    } catch (apiError) {
      failed(apiError)
    }
  }

  async function restore(rows) {
    let restored = 0
    for (const book of rows) {
      try {
        await bookApi.restore(book.id)
        restored++
      } catch (apiError) {
        toast.error(`“${book.title}”: ${toApiError(apiError).message}`)
      }
    }
    if (restored > 0) toast.success(`Đã hiện lại ${restored} cuốn.`)
    setSelected(new Set())
    books.reload()
  }

  async function exportCsv() {
    setExporting(true)
    try {
      // the same filters as the table, without its paging: the file holds every matching book
      const filters = apiParams(params)
      delete filters.page
      delete filters.size
      await bookApi.exportCsv(filters)
    } catch (apiError) {
      failed(apiError)
    } finally {
      setExporting(false)
    }
  }

  const genreOptions = genres.data ? flattenGenres(genres.data) : []
  const rows = books.data?.content ?? []
  const selectedRows = rows.filter((row) => selected.has(row.id))

  const columns = [
    {
      key: 'title',
      header: 'Sách',
      render: (book) => (
        <button type="button" onClick={() => setDetail(book)} className="flex min-w-0 items-center gap-3 text-left">
          <BookCover book={book} small className="aspect-[2/3] w-9 shrink-0" />
          <span className="min-w-0">
            <span className="block truncate font-semibold hover:text-accent">{book.title}</span>
            <span className="block truncate font-mono text-xs text-muted">{book.isbn ?? 'Không có ISBN'}</span>
          </span>
        </button>
      ),
    },
    { key: 'author', header: 'Tác giả', render: (book) => <span className="line-clamp-2">{book.author}</span> },
    {
      key: 'genres',
      header: 'Thể loại',
      render: (book) =>
        book.genres.length === 0 ? (
          <span className="text-muted">—</span>
        ) : (
          <span className="flex flex-wrap gap-1" title={book.genres.join(', ')}>
            <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">{book.genres[0]}</span>
            {book.genres.length > 1 && <span className="text-xs text-muted">+{book.genres.length - 1}</span>}
          </span>
        ),
    },
    { key: 'total', header: 'Tổng', align: 'right', render: (book) => <span className="tabular">{book.totalCopies}</span> },
    { key: 'available', header: 'Còn', align: 'right', render: (book) => <StockCell book={book} /> },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (book) => (book.active ? <StatusChip tone="green">Đang hiện</StatusChip> : <StatusChip tone="neutral">Đã ẩn</StatusChip>),
    },
    { key: 'created', header: 'Ngày tạo', render: (book) => <span className="tabular text-muted">{formatDate(book.createdAt)}</span> },
  ]

  return (
    <div>
      <PageHeader
        title="Quản lý sách"
        description={books.data ? `${books.data.totalElements.toLocaleString('vi-VN')} cuốn khớp bộ lọc.` : 'Thêm, sửa, chỉnh tồn kho và ẩn/hiện sách.'}
        actions={
          <>
            <Button variant="outlined" startIcon={exporting ? <CircularProgress size={16} /> : <Download size={17} />} disabled={exporting} onClick={exportCsv}>
              Xuất CSV
            </Button>
            <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setDialog({ kind: 'create' })}>
              Thêm sách
            </Button>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-80">
          <SearchField
            value={searchText}
            onChange={setSearchText}
            onSubmit={() => updateFilters({ q: searchText.trim() })}
            placeholder="Tên, tác giả hoặc ISBN"
          />
        </div>
        <TextField select size="small" label="Thể loại" className="min-w-48" value={params.get('genreId') ?? ''} onChange={(e) => updateFilters({ genreId: e.target.value })}>
          <MenuItem value="">Tất cả thể loại</MenuItem>
          {genreOptions.map((option) => (
            <MenuItem key={option.id} value={String(option.id)}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField select size="small" label="Tình trạng" className="min-w-36" value={params.get('availability') ?? ''} onChange={(e) => updateFilters({ availability: e.target.value })}>
          <MenuItem value="">Tất cả</MenuItem>
          <MenuItem value="AVAILABLE">Còn sách</MenuItem>
          <MenuItem value="OUT_OF_STOCK">Hết sách</MenuItem>
        </TextField>
        <TextField select size="small" label="Hiển thị" className="min-w-36" value={params.get('status') ?? 'ALL'} onChange={(e) => updateFilters({ status: e.target.value === 'ALL' ? '' : e.target.value })}>
          <MenuItem value="ALL">Tất cả</MenuItem>
          <MenuItem value="ACTIVE">Đang hiện</MenuItem>
          <MenuItem value="HIDDEN">Đã ẩn</MenuItem>
        </TextField>
      </div>

      {selectedRows.length > 0 && (
        <div className="sticky top-20 z-20 mb-3 flex flex-wrap items-center gap-2 rounded-control border border-accent/30 bg-surface p-2 pl-4 shadow-lift">
          <span className="text-sm font-semibold">Đã chọn {selectedRows.length} cuốn</span>
          <span className="flex-1" />
          <Button size="small" color="error" startIcon={<EyeOff size={15} />} onClick={() => setHiding(selectedRows.filter((b) => b.active))} disabled={!selectedRows.some((b) => b.active)}>
            Ẩn
          </Button>
          <Button size="small" startIcon={<Eye size={15} />} onClick={() => restore(selectedRows.filter((b) => !b.active))} disabled={!selectedRows.some((b) => !b.active)}>
            Hiện lại
          </Button>
          <button type="button" onClick={() => setSelected(new Set())} className="rounded-control p-1.5 text-muted hover:text-fg" aria-label="Bỏ chọn">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      {books.loading && !books.data && <TableSkeleton />}
      {books.error && <ErrorState message={books.error.message} onRetry={books.reload} />}
      {books.data &&
        (rows.length === 0 ? (
          <EmptyState icon={BookOpen} title="Không có sách nào" message="Thử bỏ bớt bộ lọc, hoặc thêm cuốn sách đầu tiên." />
        ) : (
          <>
            <DataTable
              caption="Danh sách sách"
              columns={columns}
              rows={rows}
              selection={{ selected, onChange: setSelected, label: (book) => book.title }}
              actions={(book) => (
                <button
                  type="button"
                  onClick={(e) => setMenu({ anchor: e.currentTarget, row: book })}
                  className="rounded-control p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-fg"
                  aria-label={`Thao tác với ${book.title}`}
                  aria-haspopup="menu"
                >
                  <MoreVertical size={18} aria-hidden="true" />
                </button>
              )}
            />
            <TablePagination
              component="div"
              count={books.data.totalElements}
              page={books.data.page}
              rowsPerPage={books.data.size}
              rowsPerPageOptions={PAGE_SIZES}
              onPageChange={(_, page) => updateFilters({ page: String(page) })}
              onRowsPerPageChange={(e) => updateFilters({ size: e.target.value })}
              labelRowsPerPage="Số dòng"
              labelDisplayedRows={({ from, to, count }) => `${from}–${to} / ${count}`}
            />
          </>
        ))}

      <Menu
        anchorEl={menu?.anchor}
        open={Boolean(menu)}
        onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { className: '!rounded-2xl min-w-48', elevation: 1 } }}
      >
        {menu && [
          <MenuItem
            key="view"
            onClick={() => {
              setDetail(menu.row)
              setMenu(null)
            }}
          >
            <ListItemIcon>
              <PanelRightOpen size={17} />
            </ListItemIcon>
            Xem chi tiết
          </MenuItem>,
          <MenuItem
            key="edit"
            onClick={() => {
              open('edit', menu.row.id)
              setMenu(null)
            }}
          >
            <ListItemIcon>
              <Pencil size={17} />
            </ListItemIcon>
            Sửa thông tin
          </MenuItem>,
          <MenuItem
            key="stock"
            onClick={() => {
              open('inventory', menu.row.id)
              setMenu(null)
            }}
          >
            <ListItemIcon>
              <Boxes size={17} />
            </ListItemIcon>
            Chỉnh tồn kho
          </MenuItem>,
          menu.row.active ? (
            <MenuItem
              key="hide"
              onClick={() => {
                setHiding([menu.row])
                setMenu(null)
              }}
              className="!text-[#d92d20] dark:!text-[#f97066]"
            >
              <ListItemIcon className="!text-inherit">
                <EyeOff size={17} />
              </ListItemIcon>
              Ẩn sách
            </MenuItem>
          ) : (
            <MenuItem
              key="restore"
              onClick={() => {
                restore([menu.row])
                setMenu(null)
              }}
            >
              <ListItemIcon>
                <Eye size={17} />
              </ListItemIcon>
              Hiện lại
            </MenuItem>
          ),
        ]}
      </Menu>

      {detail && <BookDetailDrawer key={detail.id} row={detail} onClose={() => setDetail(null)} />}
      {hiding && (
        <HideDialog
          books={hiding}
          onClose={() => setHiding(null)}
          onDone={() => {
            setHiding(null)
            setSelected(new Set())
            books.reload()
          }}
        />
      )}

      {/* ?new=1 comes from the "+ Tạo mới → Sách" button in the staff header */}
      {(dialog?.kind === 'create' || dialog?.kind === 'edit' || params.get('new') === '1') && (
        <BookFormDialog
          book={dialog?.book ?? null}
          genreOptions={genreOptions}
          onClose={closeDialog}
          onSubmit={async (values) => {
            if (dialog?.book) await bookApi.update(dialog.book.id, values)
            else await bookApi.create(values)
            done('Đã lưu sách.')
          }}
        />
      )}
      {dialog?.kind === 'inventory' && (
        <InventoryDialog
          book={dialog.book}
          onClose={() => setDialog(null)}
          onSubmit={async (total) => {
            await bookApi.setTotalCopies(dialog.book.id, total)
            done('Đã cập nhật tồn kho.')
          }}
        />
      )}
    </div>
  )
}
