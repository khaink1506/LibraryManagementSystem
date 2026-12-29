import { describe, expect, it } from 'vitest'
import { HANDOFF_FILES, inferStage } from './stage.js'

const file = (text = '', lastModified = 1) => ({ text, lastModified })
const states = (files) =>
  Object.fromEntries(Object.entries(inferStage(files).statuses).map(([id, s]) => [id, s.to ? `${s.state}:${s.to}` : s.state]))
const idle = { planner: 'idle', coder: 'idle', tester: 'idle', reviewer: 'idle' }

describe('inferStage', () => {
  it('không có .handoff/ thì rảnh, rỗng thì Planner làm', () => {
    expect(states(null)).toEqual(idle)
    expect(states({})).toEqual({ ...idle, planner: 'working' })
  })

  it('kế hoạch: Coder làm, hoặc chờ sếp nếu còn câu hỏi', () => {
    expect(states({ 'ke-hoach.md': file('ok') })).toEqual({ ...idle, planner: 'handoff:coder', coder: 'working' })
    const question = file('## CÂU HỎI CÒN BỎ NGỎ'.normalize('NFD'))
    expect(states({ 'ke-hoach.md': question })).toEqual({ ...idle, planner: 'waiting:sep' })
  })

  it('kết quả test: đạt thì Reviewer làm, không đạt thì dừng', () => {
    for (const text of ['KET QUA: DAT', '  KET QUA: DAT  \r\nchi tiết']) {
      expect(states({ 'ket-qua-test.md': file(text) }).reviewer).toBe('working')
    }
    expect(states({ 'ket-qua-test.md': file('KET QUA: KHONG DAT') })).toEqual({ ...idle, tester: 'handoff:sep' })
  })

  it('đánh giá mới nhất: bàn giao cho sếp kèm phán quyết', () => {
    const files = { 'danh-gia.md': file('PHAN QUYET: CAN SUA\r\n') }
    expect(states(files).reviewer).toBe('handoff:sep')
    expect(inferStage(files).step).toContain('CAN SUA')
  })

  it('doi-sua: đủ file nhưng thay-doi mới nhất thì Tester làm', () => {
    const files = Object.fromEntries(HANDOFF_FILES.map((n) => [n, file('', 1)]))
    files['thay-doi.md'] = file('', 2)
    expect(states(files).tester).toBe('working')
  })

  it('trùng thời điểm thì file sau trong chuỗi thắng', () => {
    expect(states({ 'ke-hoach.md': file(), 'thay-doi.md': file() }).tester).toBe('working')
  })
})
