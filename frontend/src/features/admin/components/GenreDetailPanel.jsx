import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import FormControlLabel from '@mui/material/FormControlLabel'
import MenuItem from '@mui/material/MenuItem'
import Switch from '@mui/material/Switch'
import TextField from '@mui/material/TextField'
import { Ban, BookOpen, Trash2 } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { bookApi } from '../../../api/bookApi'
import { toApiError } from '../../../api/errors'
import { useApiData } from '../../../api/useApiData'
import BookCover from '../../catalog/components/BookCover'
import { GENRE_COLORS, GENRE_ICONS, GenreIcon } from '../genreStyle'

const ROOT = ''

// node: the edited genre (null when creating); parentOptions: [{ id, label }] already without the node's own subtree.
// onSave(values) returns a promise; its rejection is shown in the form. Remount with a new `key` to reset the form.
export default function GenreDetailPanel({ node, parentId, parentOptions, onSave, onCancel, onDelete }) {
  const [values, setValues] = useState({
    name: node?.name ?? '',
    parentId: parentId ?? ROOT,
    description: node?.description ?? '',
    icon: node?.icon ?? null,
    color: node?.color ?? null,
    active: node?.active ?? true,
  })
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const set = (field) => (value) => setValues((previous) => ({ ...previous, [field]: value }))

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await onSave({ ...values, parentId: values.parentId === ROOT ? null : values.parentId })
    } catch (apiError) {
      setError(toApiError(apiError))
    } finally {
      setSubmitting(false)
    }
  }

  const tint = values.color ?? 'var(--accent)'

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleSubmit} noValidate className="card flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-control" style={{ color: tint, background: `color-mix(in srgb, ${tint} 14%, transparent)` }}>
            <GenreIcon name={values.icon} size={22} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-semibold">{node ? node.name : 'Thể loại mới'}</h2>
            <p className="text-sm text-muted">{node ? `${node.bookCount} sách · ${node.children.length} thể loại con` : 'Điền thông tin rồi bấm Lưu'}</p>
          </div>
        </div>

        {error && Object.keys(error.fieldErrors).length === 0 && <Alert severity="error">{error.message}</Alert>}

        <TextField
          label="Tên thể loại"
          required
          autoFocus={!node}
          value={values.name}
          onChange={(e) => set('name')(e.target.value)}
          error={Boolean(error?.fieldErrors.name)}
          helperText={error?.fieldErrors.name}
          slotProps={{ htmlInput: { maxLength: 100 } }}
        />
        <TextField select label="Thể loại cha" value={values.parentId} onChange={(e) => set('parentId')(e.target.value)}>
          <MenuItem value={ROOT}>(Không có — thể loại gốc)</MenuItem>
          {parentOptions.map((option) => (
            <MenuItem key={option.id} value={option.id}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Mô tả"
          multiline
          minRows={2}
          value={values.description}
          onChange={(e) => set('description')(e.target.value)}
          error={Boolean(error?.fieldErrors.description)}
          helperText={error?.fieldErrors.description ?? `${values.description.length}/500`}
          slotProps={{ htmlInput: { maxLength: 500 } }}
        />

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Biểu tượng</legend>
          <div className="flex flex-wrap gap-1.5">
            <SwatchButton label="Mặc định" pressed={values.icon == null} onClick={() => set('icon')(null)}>
              <Ban size={16} />
            </SwatchButton>
            {Object.entries(GENRE_ICONS).map(([key, KeyIcon]) => (
              <SwatchButton key={key} label={key} pressed={values.icon === key} onClick={() => set('icon')(key)}>
                <KeyIcon size={16} />
              </SwatchButton>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Màu</legend>
          <div className="flex flex-wrap items-center gap-1.5">
            <SwatchButton label="Màu mặc định" pressed={values.color == null} onClick={() => set('color')(null)}>
              <Ban size={16} />
            </SwatchButton>
            {GENRE_COLORS.map((color) => (
              <SwatchButton key={color} label={color} pressed={values.color === color} onClick={() => set('color')(color)}>
                <span className="size-5 rounded-full" style={{ background: color }} />
              </SwatchButton>
            ))}
            <label className="ml-1 flex items-center gap-2 text-sm text-muted">
              Tùy chọn
              <input
                type="color"
                value={values.color ?? '#6366F1'}
                onChange={(e) => set('color')(e.target.value.toUpperCase())}
                className="size-9 cursor-pointer rounded-control border border-line bg-surface"
              />
            </label>
          </div>
          {error?.fieldErrors.color && <p className="mt-1 text-xs text-[#d92d20]">{error.fieldErrors.color}</p>}
        </fieldset>

        <FormControlLabel
          control={<Switch checked={values.active} onChange={(e) => set('active')(e.target.checked)} />}
          label={values.active ? 'Đang hiển thị trong danh mục' : 'Đang ẩn (cùng các thể loại con) khỏi danh mục'}
        />

        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
          {node && (
            <Button color="error" startIcon={<Trash2 size={16} />} onClick={() => onDelete(node)}>
              Xóa
            </Button>
          )}
          <span className="flex-1" />
          <Button onClick={onCancel}>{node ? 'Hoàn tác' : 'Hủy'}</Button>
          <Button type="submit" variant="contained" disabled={submitting}>
            {node ? 'Lưu thay đổi' : 'Tạo thể loại'}
          </Button>
        </div>
      </form>

      {node && <GenreBooks genreId={node.id} />}
    </div>
  )
}

function SwatchButton({ label, pressed, onClick, children }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={`flex size-9 items-center justify-center rounded-control border transition-colors ${
        pressed ? 'border-accent bg-accent/10 text-accent ring-2 ring-accent/30' : 'border-line text-muted hover:bg-surface-2'
      }`}
    >
      {children}
    </button>
  )
}

const BOOKS_SHOWN = 8

// books in this genre or its sub-genres (the backend expands genreId to the subtree), hidden books included
function GenreBooks({ genreId }) {
  const load = useCallback(() => bookApi.adminSearch({ genreId: [genreId], status: 'ALL', size: BOOKS_SHOWN, sort: 'title,asc' }), [genreId])
  const { data, error, loading } = useApiData(load)

  return (
    <section className="card p-4 sm:p-5" aria-labelledby="genre-books-title">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 id="genre-books-title" className="font-semibold">
          Sách trong thể loại {data && <span className="tabular text-muted">({data.totalElements})</span>}
        </h3>
        {data?.totalElements > BOOKS_SHOWN && (
          <Link to={`/admin/books?genreId=${genreId}`} className="text-sm font-medium text-accent hover:underline">
            Xem tất cả
          </Link>
        )}
      </div>
      {loading && !data && <div className="skeleton h-24" aria-hidden="true" />}
      {error && <p className="text-sm text-muted">{error.message}</p>}
      {data &&
        (data.content.length === 0 ? (
          <p className="flex items-center gap-2 py-4 text-sm text-muted">
            <BookOpen size={16} aria-hidden="true" /> Chưa có sách nào.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {data.content.map((book) => (
              <li key={book.id} className="flex items-center gap-3 py-2">
                <BookCover book={book} small className="aspect-[2/3] w-8 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{book.title}</p>
                  <p className="truncate text-xs text-muted">{book.author}</p>
                </div>
                {!book.active && <span className="chip chip-neutral">Đã ẩn</span>}
              </li>
            ))}
          </ul>
        ))}
    </section>
  )
}
