import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { toApiError } from '../../../api/errors'

// book: BookResponse (needs onHold/borrowed counts); onSubmit(totalCopies) returns a promise
export default function InventoryDialog({ book, onClose, onSubmit }) {
  const [total, setTotal] = useState(String(book.totalCopies))
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const inUse = book.borrowedCopies + book.onHoldCopies

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await onSubmit(Number(total))
    } catch (apiError) {
      setError(toApiError(apiError))
      setSubmitting(false)
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>Tồn kho: {book.title}</DialogTitle>
        <DialogContent className="flex flex-col gap-3">
          <Typography variant="body2" color="text.secondary">
            Còn trên kệ: {book.availableCopies} · Đang giữ cho bạn đọc: {book.onHoldCopies} · Đang được mượn: {book.borrowedCopies}
          </Typography>
          {error && <Alert severity="error">{error.fieldErrors.totalCopies ?? error.message}</Alert>}
          <TextField
            label="Tổng số bản"
            type="number"
            autoFocus
            margin="dense"
            value={total}
            onChange={(event) => setTotal(event.target.value)}
            helperText={`Không được nhỏ hơn ${inUse} (số bản đang mượn + đang giữ)`}
            slotProps={{ htmlInput: { min: inUse } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Hủy</Button>
          <Button type="submit" variant="contained" disabled={submitting}>
            Cập nhật
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
