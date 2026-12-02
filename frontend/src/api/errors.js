// Turns an Axios error carrying the backend's ProblemDetail into { code, message, fieldErrors: { field: message } }
export function toApiError(error) {
  const problem = error?.response?.data
  if (!problem?.code) {
    return { code: 'NETWORK', message: 'Không thể kết nối máy chủ. Vui lòng thử lại.', fieldErrors: {} }
  }
  const fieldErrors = Object.fromEntries((problem.errors ?? []).map((e) => [e.field, e.message]))
  return { code: problem.code, message: problem.detail, fieldErrors }
}
