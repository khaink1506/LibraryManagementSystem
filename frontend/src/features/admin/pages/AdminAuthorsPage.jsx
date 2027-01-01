import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Pagination from '@mui/material/Pagination'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import { Pencil, PenLine, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { authorApi } from '../../../api/authorApi'
import { toApiError } from '../../../api/errors'
import { useApiData } from '../../../api/useApiData'
import DataTable, { TableSkeleton } from '../../../components/DataTable'
import PageHeader from '../../../components/PageHeader'
import SearchField from '../../../components/SearchField'
import { EmptyState, ErrorState } from '../../../components/StatusStates'
import { toast } from '../../../lib/toast'

// author: null creates a new one
function AuthorDialog({ author, onClose, onDone }) {
  const [name, setName] = useState(author?.name ?? '')
  const [state, setState] = useState({ busy: false, error: null })
  const nameError = state.error?.fieldErrors.name

  async function submit(event) {
    event.preventDefault()
    if (!name.trim() || state.busy) return
    setState({ busy: true, error: null })
    try {
      if (author) await authorApi.update(author.id, { name })
      else await authorApi.create({ name })
      onDone(author ? 'Đã cập nhật tác giả.' : 'Đã thêm tác giả.')
    } catch (apiError) {
      setState({ busy: false, error: toApiError(apiError) })
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={submit}>
        <DialogTitle>{author ? 'Sửa tác giả' : 'Thêm tác giả'}</DialogTitle>
        <DialogContent className="flex flex-col gap-3 text-sm">
          <TextField
            autoFocus
            required
            fullWidth
            margin="dense"
            label="Tên tác giả"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={!!nameError}
            helperText={nameError}
            slotProps={{ htmlInput: { maxLength: 255 } }}
          />
          {author?.bookCount > 0 && <p>Tên trên {author.bookCount} sách của tác giả này sẽ đổi theo.</p>}
          {state.error && !nameError && <Alert severity="error">{state.error.message}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Hủy</Button>
          <Button type="submit" variant="contained" disabled={state.busy || !name.trim()}>
            Lưu
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

function DeleteDialog({ author, onClose, onDone }) {
  const [state, setState] = useState({ busy: false, error: null })

  async function submit() {
    setState({ busy: true, error: null })
    try {
      await authorApi.remove(author.id)
      onDone(`Đã xóa tác giả ${author.name}.`)
    } catch (apiError) {
      setState({ busy: false, error: toApiError(apiError) })
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Xóa tác giả {author.name}?</DialogTitle>
      <DialogContent className="flex flex-col gap-3 text-sm">
        <p>Không thể hoàn tác.</p>
        {state.error && <Alert severity="error">{state.error.message}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Hủy</Button>
        <Button variant="contained" color="error" onClick={submit} disabled={state.busy}>
          Xóa
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default function AdminAuthorsPage() {
  const [params, setParams] = useSearchParams()
  const query = params.toString()
  const [searchText, setSearchText] = useState(params.get('q') ?? '')
  const loadAuthors = useCallback(() => authorApi.search(Object.fromEntries(new URLSearchParams(query))), [query])
  const authors = useApiData(loadAuthors)
  // { author } of the open form (author: null = new); the delete dialog holds the row itself
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  function updateFilters(changes) {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  // a delete, or a rename that drops out of the search, can leave a later page empty
  useEffect(() => {
    const page = authors.data?.page
    // comparing with the URL stops a second step back while the previous page is still loading
    // (as numbers: a hand-typed ?page=01 is page 1)
    if (page > 0 && authors.data.content.length === 0 && Number(params.get('page')) === page) {
      const next = new URLSearchParams(params)
      next.set('page', String(Math.max(0, Math.min(page - 1, authors.data.totalPages - 1))))
      setParams(next, { replace: true })
    }
  }, [authors.data, params, setParams])

  const rows = authors.data?.content ?? []

  const columns = [
    { key: 'name', header: 'Tên', render: (row) => <p className="font-semibold break-words">{row.name}</p> },
    { key: 'books', header: 'Số sách', align: 'right', render: (row) => <span className="tabular">{row.bookCount}</span> },
  ]

  function actions(row) {
    const inUse = row.bookCount > 0
    return (
      <span className="inline-flex items-center gap-0.5">
        <Tooltip title="Sửa">
          <IconButton size="small" onClick={() => setEditing({ author: row })} aria-label={`Sửa ${row.name}`}>
            <Pencil size={16} />
          </IconButton>
        </Tooltip>
        <Tooltip title={inUse ? 'Tác giả đang có sách, chưa thể xóa' : 'Xóa'}>
          <span>
            <IconButton size="small" color="error" disabled={inUse} onClick={() => setDeleting(row)} aria-label={`Xóa ${row.name}`}>
              <Trash2 size={16} />
            </IconButton>
          </span>
        </Tooltip>
      </span>
    )
  }

  return (
    <div>
      <PageHeader
        title="Tác giả"
        description="Tên tác giả dùng cho sách trong thư viện."
        actions={
          <Button variant="contained" startIcon={<Plus size={17} />} onClick={() => setEditing({ author: null })}>
            Thêm tác giả
          </Button>
        }
      />
      <div className="mb-5 w-full sm:w-80">
        <SearchField value={searchText} onChange={setSearchText} onSubmit={() => updateFilters({ q: searchText.trim() })} placeholder="Tìm theo tên tác giả" />
      </div>

      {authors.loading && !authors.data && <TableSkeleton />}
      {authors.error && <ErrorState message={authors.error.message} onRetry={authors.reload} />}
      {authors.data &&
        (rows.length === 0 ? (
          // an empty later page is about to step back, so it says nothing
          authors.data.page === 0 && <EmptyState icon={PenLine} message={params.get('q') ? 'Không tìm thấy tác giả.' : 'Chưa có tác giả nào.'} />
        ) : (
          <DataTable caption="Danh sách tác giả" columns={columns} rows={rows} actions={actions} />
        ))}
      {authors.data?.totalPages > 1 && (
        <div className="mt-6 flex justify-center">
          <Pagination shape="rounded" count={authors.data.totalPages} page={authors.data.page + 1} onChange={(_, page) => updateFilters({ page: String(page - 1) })} />
        </div>
      )}

      {editing && (
        <AuthorDialog
          author={editing.author}
          onClose={() => setEditing(null)}
          onDone={(message) => {
            setEditing(null)
            toast.success(message)
            authors.reload()
          }}
        />
      )}
      {deleting && (
        <DeleteDialog
          author={deleting}
          onClose={() => setDeleting(null)}
          onDone={(message) => {
            setDeleting(null)
            toast.success(message)
            authors.reload()
          }}
        />
      )}
    </div>
  )
}
