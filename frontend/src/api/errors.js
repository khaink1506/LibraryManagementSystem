// Turns an Axios error carrying the backend's ApiResponse error ({ success: false, code, message, errors })
// into { code, message, fieldErrors: { field: message } }
export function toApiError(error) {
  const body = error?.response?.data
  if (!body?.code) {
    return { code: 'NETWORK', message: 'Không thể kết nối máy chủ. Vui lòng thử lại.', fieldErrors: {} }
  }
  const fieldErrors = Object.fromEntries((body.errors ?? []).map((e) => [e.field, e.message]))
  return { code: body.code, message: body.message, fieldErrors }
}
