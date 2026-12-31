import CircularProgress from '@mui/material/CircularProgress'
import TextField from '@mui/material/TextField'
import { ImagePlus, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { bookApi } from '../../../api/bookApi'
import { toApiError } from '../../../api/errors'
import BookCover from '../../catalog/components/BookCover'

const MAX_BYTES = 2 * 1024 * 1024

// value: the book's coverUrl ('' = none). Drop or pick an image (uploaded at once), or paste a link.
export default function CoverDropzone({ value, title, onChange, error }) {
  const input = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState(null)

  async function upload(file) {
    if (!file) return
    // quick feedback only: the server checks the real content and size again
    if (file.size > MAX_BYTES) return setUploadError('Ảnh tối đa 2 MB')
    setUploadError(null)
    setUploading(true)
    try {
      onChange((await bookApi.uploadCover(file)).url)
    } catch (apiError) {
      setUploadError(toApiError(apiError).message)
    } finally {
      setUploading(false)
      input.current.value = ''
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => input.current.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          upload(e.dataTransfer.files[0])
        }}
        className={`group relative flex aspect-[2/3] w-full flex-col items-center justify-center overflow-hidden rounded-card border-2 border-dashed transition-colors ${
          dragging ? 'border-accent bg-accent/5' : 'border-line hover:border-accent/50'
        }`}
        aria-label={value ? 'Đổi ảnh bìa' : 'Tải ảnh bìa lên'}
      >
        {value ? (
          <>
            <BookCover book={{ title: title || 'Ảnh bìa', coverUrl: value }} className="absolute inset-0 h-full w-full !rounded-none" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-sm font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
              <Upload size={18} className="mr-1.5" aria-hidden="true" /> Đổi ảnh
            </span>
          </>
        ) : (
          <span className="flex flex-col items-center gap-2 px-4 text-center text-sm text-muted">
            <ImagePlus size={28} className="text-accent" aria-hidden="true" />
            <span>
              <strong className="text-fg">Kéo ảnh vào đây</strong> hoặc bấm để chọn
            </span>
            <span className="text-xs">JPG, PNG, WebP · tối đa 2 MB</span>
          </span>
        )}
        {uploading && (
          <span className="absolute inset-0 flex items-center justify-center bg-surface/70">
            <CircularProgress size={28} />
          </span>
        )}
      </button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => upload(e.target.files[0])} />
      {(uploadError || error) && <p className="text-xs text-[#d92d20] dark:text-[#f97066]">{uploadError ?? error}</p>}
      {value && (
        <button type="button" onClick={() => onChange('')} className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-muted hover:text-fg">
          <Trash2 size={14} aria-hidden="true" /> Bỏ ảnh bìa
        </button>
      )}
      <TextField
        size="small"
        label="Hoặc dán link ảnh"
        placeholder="https://..."
        value={value.startsWith('/api/covers/') || value.startsWith('/seed-covers/') ? '' : value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
