import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Rating from '@mui/material/Rating'
import TextField from '@mui/material/TextField'
import { useCallback, useState } from 'react'
import { toApiError } from '../../../api/errors'
import { reviewApi } from '../../../api/reviewApi'
import { useApiData } from '../../../api/useApiData'
import Avatar from '../../../components/Avatar'
import { formatDateTime } from '../../fines/payment'

// runs an action and keeps a server refusal inside the dialog
function useSubmit(action, onDone) {
  const [state, setState] = useState({ busy: false, error: null })
  async function submit() {
    setState({ busy: true, error: null })
    try {
      onDone(await action())
    } catch (apiError) {
      setState({ busy: false, error: toApiError(apiError) })
    }
  }
  return { ...state, submit }
}

// the reason is optional and only seen by admins (the author just sees "hidden")
export function HideReviewDialog({ review, onClose, onDone }) {
  const [reason, setReason] = useState('')
  const { busy, error, submit } = useSubmit(() => reviewApi.hide(review.id, reason), () => onDone(`Đã ẩn đánh giá của ${review.memberName}.`))
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Ẩn đánh giá?</DialogTitle>
      <DialogContent className="flex flex-col gap-3 text-sm">
        <p>
          Đánh giá {review.rating}★ của <strong>{review.memberName}</strong> sẽ không hiển thị trên trang sách và không còn tính vào điểm trung bình. Người viết vẫn
          thấy đánh giá của mình kèm thông báo đã bị ẩn.
        </p>
        <TextField
          label="Lý do (chỉ quản trị viên thấy)"
          size="small"
          multiline
          minRows={2}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          helperText={`${reason.length}/500`}
          slotProps={{ htmlInput: { maxLength: 500 } }}
        />
        {error && <Alert severity="error">{error.message}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Hủy</Button>
        <Button variant="contained" color="warning" onClick={submit} disabled={busy}>
          Ẩn đánh giá
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export function DeleteReviewDialog({ review, onClose, onDone }) {
  const { busy, error, submit } = useSubmit(() => reviewApi.adminRemove(review.id), () => onDone(`Đã xóa đánh giá của ${review.memberName}.`))
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Xóa vĩnh viễn đánh giá?</DialogTitle>
      <DialogContent className="flex flex-col gap-3 text-sm">
        <p>
          Đánh giá của <strong>{review.memberName}</strong> cùng lượt "hữu ích" và báo cáo của nó sẽ bị xóa, không khôi phục được. Người viết có thể viết đánh giá mới.
        </p>
        <p className="text-muted">Muốn giữ lại để đối chiếu thì hãy chọn Ẩn thay vì Xóa.</p>
        {error && <Alert severity="error">{error.message}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Hủy</Button>
        <Button variant="contained" color="error" onClick={submit} disabled={busy}>
          Xóa vĩnh viễn
        </Button>
      </DialogActions>
    </Dialog>
  )
}

// full text and the open reports; onAction(kind) lets the page open hide/delete, onDone after unhide/dismiss here
export function ReviewDetailDialog({ reviewId, onClose, onAction, onDone }) {
  const load = useCallback(() => reviewApi.adminDetail(reviewId), [reviewId])
  const { data, error } = useApiData(load)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState(null)
  const review = data?.review

  async function run(action, message) {
    setBusy(true)
    setActionError(null)
    try {
      await action()
      onDone(message)
    } catch (apiError) {
      setActionError(toApiError(apiError))
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Chi tiết đánh giá</DialogTitle>
      <DialogContent className="flex flex-col gap-4">
        {error && <Alert severity="error">{error.message}</Alert>}
        {!data && !error && <div className="skeleton h-48" aria-hidden="true" />}
        {review && (
          <>
            <div className="flex items-center gap-3">
              <Avatar name={review.memberName} src={review.memberAvatarUrl} size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{review.memberName}</p>
                <p className="truncate text-xs text-muted">
                  {review.memberEmail} · về “{review.bookTitle}”
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Rating value={review.rating} readOnly size="small" aria-label={`${review.rating} sao`} />
              <span className="text-xs text-muted">
                {formatDateTime(review.createdAt)}
                {review.updatedAt !== review.createdAt && ` · sửa ${formatDateTime(review.updatedAt)}`}
              </span>
            </div>
            <p className="rounded-control bg-surface-2 p-3 text-sm leading-6 whitespace-pre-line">{review.comment || <span className="text-muted">(Không có nội dung, chỉ chấm sao)</span>}</p>
            {review.hidden && (
              <Alert severity="warning">
                Đã ẩn {review.hiddenBy && `bởi ${review.hiddenBy}`} lúc {formatDateTime(review.hiddenAt)}
                {review.hideReason && ` — ${review.hideReason}`}
              </Alert>
            )}
            <section>
              <h3 className="mb-2 text-sm font-semibold">Báo cáo từ bạn đọc ({data.reports.length})</h3>
              {data.reports.length === 0 ? (
                <p className="text-sm text-muted">Không có báo cáo nào đang chờ xử lý.</p>
              ) : (
                <ul className="divide-y divide-line rounded-control border border-line">
                  {data.reports.map((report, index) => (
                    <li key={index} className="p-3 text-sm">
                      <p>“{report.reason}”</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {report.reporter} · {formatDateTime(report.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            {actionError && <Alert severity="error">{actionError.message}</Alert>}
          </>
        )}
      </DialogContent>
      <DialogActions className="flex-wrap">
        {review && (
          <>
            <Button color="error" onClick={() => onAction('delete', review)} disabled={busy}>
              Xóa
            </Button>
            <span className="flex-1" />
            {!review.hidden && data.reports.length > 0 && (
              <Button onClick={() => run(() => reviewApi.dismissReports(review.id), 'Đã đánh dấu đã xem xét, đánh giá được giữ lại.')} disabled={busy}>
                Đã xem xét
              </Button>
            )}
            {review.hidden ? (
              <Button variant="contained" onClick={() => run(() => reviewApi.unhide(review.id), 'Đã hiện lại đánh giá.')} disabled={busy}>
                Hiện lại
              </Button>
            ) : (
              <Button variant="contained" color="warning" onClick={() => onAction('hide', review)} disabled={busy}>
                Ẩn
              </Button>
            )}
          </>
        )}
        <Button onClick={onClose}>Đóng</Button>
      </DialogActions>
    </Dialog>
  )
}
