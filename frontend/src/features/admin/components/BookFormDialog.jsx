import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import { bookApi } from '../../../api/bookApi'
import { toApiError } from '../../../api/errors'
import CoverDropzone from './CoverDropzone'

// chips of author names: suggestions come from the author list as you type (debounced, like the catalog's
// AuthorPicker); a new name is typed and kept with Enter, and the backend adds it to the list on save
function AuthorsField({ value, onChange, error }) {
  const [input, setInput] = useState('')
  const [options, setOptions] = useState([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    let active = true
    const timer = setTimeout(() => {
      bookApi
        .adminAuthors({ q: input, size: 10 })
        .then((page) => active && setOptions(page.content.map((author) => author.name)))
        .catch(() => {})
    }, 250)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [input, open])

  return (
    <Autocomplete
      multiple
      freeSolo
      // text typed but not confirmed with Enter is kept when the field loses focus, instead of being lost
      autoSelect
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      options={options}
      filterOptions={(names) => names.filter((name) => !value.includes(name))}
      value={value}
      // "A, B" typed or pasted at once becomes two authors, as the old single text field worked
      onChange={(_, next) => onChange([...new Set(next.flatMap((name) => name.split(',')).map((name) => name.trim()).filter(Boolean))])}
      inputValue={input}
      onInputChange={(_, next, reason) => reason !== 'reset' && setInput(next)}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Tác giả"
          required
          error={Boolean(error)}
          helperText={error ?? 'Gõ tên rồi nhấn Enter; chọn tên có sẵn để dùng lại tác giả đã có'}
        />
      )}
    />
  )
}

// business error codes that belong to one specific field
const CODE_TO_FIELD = { INVALID_ISBN: 'isbn', BOOK_ISBN_TAKEN: 'isbn', GENRE_NOT_FOUND: 'genreIds' }

const CURRENT_YEAR = new Date().getFullYear()

const EMPTY = { title: '', authors: [], isbn: '', publisher: '', publishedYear: '', language: '', coverUrl: '', description: '', genreIds: [], totalCopies: '1' }

// book: null to create, or a BookResponse to edit. genreOptions: [{ id, label }]
export default function BookFormDialog({ book, genreOptions, onClose, onSubmit }) {
  // copy only the form's own fields, so read-only data (id, stock counts...) is never sent back
  const [form, setForm] = useState(() =>
    book
      ? {
          ...Object.fromEntries(Object.keys(EMPTY).map((key) => [key, book[key] ?? ''])),
          authors: book.authors.map((a) => a.name),
          genreIds: book.genres.map((g) => g.id),
        }
      : EMPTY,
  )
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    // the obvious mistakes, before the round trip; the backend checks everything again (ISBN, genres, lengths)
    const found = {}
    if (!form.title.trim()) found.title = 'Nhập tên sách'
    if (form.authors.length === 0) found.authors = 'Nhập ít nhất một tác giả'
    const year = Number(form.publishedYear)
    if (form.publishedYear !== '' && (!Number.isInteger(year) || year < 1000 || year > CURRENT_YEAR + 1)) found.publishedYear = 'Năm không hợp lệ'
    const copies = Number(form.totalCopies)
    if (!book && (form.totalCopies === '' || !Number.isInteger(copies) || copies < 0)) found.totalCopies = 'Số bản là số nguyên từ 0'
    if (Object.keys(found).length > 0) return setError({ message: '', fieldErrors: found })
    setSubmitting(true)
    setError(null)
    const toNumber = (value) => (value === '' ? null : Number(value))
    try {
      await onSubmit({ ...form, publishedYear: toNumber(form.publishedYear), totalCopies: toNumber(form.totalCopies) })
    } catch (apiError) {
      const parsed = toApiError(apiError)
      const field = CODE_TO_FIELD[parsed.code]
      setError(field ? { ...parsed, fieldErrors: { [field]: parsed.message } } : parsed)
      setSubmitting(false)
    }
  }

  const fieldError = (name) => error?.fieldErrors[name]
  // the backend reports author problems as authors, authors[2] or authorsTextWithinLimit
  const authorsError = Object.entries(error?.fieldErrors ?? {}).find(([key]) => key.startsWith('authors'))?.[1]
  const field = (name, label, props = {}) => (
    <TextField
      label={label}
      value={form[name]}
      onChange={(event) => setForm({ ...form, [name]: event.target.value })}
      error={Boolean(fieldError(name))}
      helperText={fieldError(name) ?? props.helperText}
      {...props}
    />
  )
  const hasFieldErrors = error && Object.keys(error.fieldErrors).length > 0

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>{book ? `Sửa "${book.title}"` : 'Thêm sách'}</DialogTitle>
        <DialogContent className="grid gap-6 pt-2 md:grid-cols-[220px_1fr]">
          <CoverDropzone
            value={form.coverUrl}
            title={form.title}
            onChange={(coverUrl) => setForm({ ...form, coverUrl })}
            error={fieldError('coverUrl')}
          />
          <div className="flex min-w-0 flex-col gap-4">
          {error && !hasFieldErrors && <Alert severity="error">{error.message}</Alert>}
          {field('title', 'Tên sách', { required: true, autoFocus: true, margin: 'dense' })}
          <AuthorsField value={form.authors} onChange={(authors) => setForm({ ...form, authors })} error={authorsError} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field('isbn', 'ISBN', { helperText: 'ISBN-10 hoặc ISBN-13, có thể để trống' })}
            {field('publishedYear', 'Năm xuất bản', { type: 'number' })}
            {field('publisher', 'Nhà xuất bản')}
            {field('language', 'Ngôn ngữ')}
          </div>
          <TextField
            select
            label="Thể loại"
            value={form.genreIds}
            onChange={(event) => setForm({ ...form, genreIds: event.target.value })}
            slotProps={{ select: { multiple: true } }}
            error={Boolean(fieldError('genreIds'))}
            helperText={fieldError('genreIds')}
          >
            {genreOptions.map((option) => (
              <MenuItem key={option.id} value={option.id}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
          {field('description', 'Mô tả', { multiline: true, minRows: 4, helperText: `${form.description.length}/4000` })}
          {/* stock of an existing book is changed with the separate "Tồn kho" action, which enforces the in-use rule */}
          {!book && field('totalCopies', 'Số bản ban đầu', { type: 'number' })}
          </div>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Hủy</Button>
          <Button type="submit" variant="contained" disabled={submitting}>
            Lưu
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
