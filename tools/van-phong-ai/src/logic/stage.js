import { AGENTS, nameOf } from './agents.js'

// Thứ tự trong chuỗi: khi trùng lastModified, file đứng sau được ưu tiên.
export const HANDOFF_FILES = ['ke-hoach.md', 'thay-doi.md', 'ket-qua-test.md', 'diff.patch', 'danh-gia.md']

const OPEN_QUESTION = 'CÂU HỎI CÒN BỎ NGỎ'
const firstLine = (text) => text.split('\n')[0].trim()

function result(step, changes = {}) {
  const statuses = Object.fromEntries(AGENTS.map((a) => [a.id, { state: 'idle' }]))
  return { step, statuses: { ...statuses, ...changes } }
}

const working = { state: 'working' }
const handoff = (to) => ({ state: 'handoff', to })

// Đoán bước hiện tại từ nội dung .handoff/ (null nếu không có thư mục).
export function inferStage(files) {
  if (!files) return result('Chưa có .handoff/')

  let latest
  for (const name of HANDOFF_FILES) {
    if (files[name] && (!latest || files[name].lastModified >= files[latest].lastModified)) latest = name
  }
  const text = latest ? files[latest].text.normalize('NFC') : ''

  switch (latest) {
    case 'ke-hoach.md':
      if (text.includes(OPEN_QUESTION)) {
        return result('Kế hoạch có câu hỏi, chờ sếp', { planner: { state: 'waiting', to: 'sep' } })
      }
      return result('Coder đang làm', { planner: handoff('coder'), coder: working })
    case 'thay-doi.md':
      return result('Tester đang kiểm thử', { coder: handoff('tester'), tester: working })
    case 'ket-qua-test.md':
      if (firstLine(text) === 'KET QUA: DAT') {
        return result('Reviewer đang đánh giá', { tester: handoff('reviewer'), reviewer: working })
      }
      return result('Test không đạt, quy trình dừng', { tester: handoff('sep') })
    case 'diff.patch':
      return result('Reviewer đang đánh giá', { reviewer: working })
    case 'danh-gia.md': {
      const verdict = firstLine(text).match(/^PHAN QUYET:\s*(.+)$/)?.[1] ?? 'chưa rõ'
      return result(`Chờ ${nameOf('sep')}, phán quyết: ${verdict}`, { reviewer: handoff('sep') })
    }
    default:
      return result('Planner đang lập kế hoạch', { planner: working })
  }
}

export function describeStatus({ state, to }) {
  if (state === 'working') return 'Đang làm'
  if (state === 'handoff') return `Đang bàn giao cho ${nameOf(to)}`
  if (state === 'waiting') return 'Chờ sếp'
  return 'Đang uống cà phê'
}
