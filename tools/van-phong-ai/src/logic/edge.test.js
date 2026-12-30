import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DEMO_STEPS } from './demo.js'
import {
  COFFEE_SPOTS, DESKS, HANDOFF_POINTS, HEIGHT, MEETING_TABLE, PLANTS, SEATS, WALLS, WIDTH, isWalkable,
} from './layout.js'
import { findPath } from './pathfinding.js'
import { readHandoff } from './readHandoff.js'
import { describeStatus, inferStage } from './stage.js'
import { advance, createWalker, setStatus } from './walker.js'

const file = (text = '', lastModified = 1) => ({ text, lastModified })

const fail = (name) => Promise.reject(Object.assign(new Error(name), { name }))

// Thư mục giả, chỉ có các hàm đọc; ghi lại file nào bị đọc nội dung.
function fakeProject(entries, read = []) {
  const handoff = {
    getFileHandle: (name, options) => {
      expect(options).toBeUndefined() // không bao giờ { create: true }
      if (!(name in entries)) return fail('NotFoundError')
      return Promise.resolve({
        getFile: async () => ({ lastModified: 7, text: async () => (read.push(name), entries[name]) }),
      })
    },
  }
  return { getDirectoryHandle: () => (entries ? Promise.resolve(handoff) : fail('NotFoundError')) }
}

describe('readHandoff', () => {
  it('không có .handoff/ trả null, thư mục rỗng trả {}', async () => {
    expect(await readHandoff(fakeProject(null))).toBeNull()
    expect(await readHandoff(fakeProject({}))).toEqual({})
  })

  it('chỉ đọc file đã biết, không đọc nội dung diff.patch', async () => {
    const read = []
    const files = await readHandoff(fakeProject({ 'ke-hoach.md': 'a', 'diff.patch': 'b', 'la.txt': 'c' }, read))
    expect(files).toEqual({ 'ke-hoach.md': file('a', 7), 'diff.patch': file('', 7) })
    expect(read).toEqual(['ke-hoach.md'])
  })

  it('lỗi mất quyền được ném ra để hiện ở dòng trạng thái', async () => {
    const denied = { getDirectoryHandle: () => fail('NotAllowedError') }
    await expect(readHandoff(denied)).rejects.toThrow('NotAllowedError')
  })
})

describe('inferStage: đầu vào xấu', () => {
  it('kết quả test rỗng hoặc sai định dạng không được coi là đạt', () => {
    for (const text of ['', '\nKET QUA: DAT', 'ket qua: dat', 'KET QUA: DAT MOT PHAN', '# KET QUA: DAT']) {
      const { statuses } = inferStage({ 'ket-qua-test.md': file(text) })
      expect(statuses.reviewer.state, JSON.stringify(text)).toBe('idle')
      expect(statuses.tester).toEqual({ state: 'handoff', to: 'sep' })
    }
  })

  it('đánh giá rỗng hoặc sai định dạng ghi "chưa rõ"', () => {
    for (const text of ['', 'CHOT', 'PHAN QUYET:']) {
      expect(inferStage({ 'danh-gia.md': file(text) }).step).toContain('chưa rõ')
    }
  })

  it('file lạ bị bỏ qua', () => {
    expect(inferStage({ 'ghi-chu.md': file('x', 99) }).statuses.planner.state).toBe('working')
  })

  it('mô tả trạng thái tiếng Việt', () => {
    expect([{ state: 'working' }, { state: 'handoff', to: 'sep' }, { state: 'waiting', to: 'sep' }, { state: 'idle' }]
      .map(describeStatus)).toEqual(['Đang làm', 'Đang bàn giao cho Sếp', 'Chờ sếp', 'Đang uống cà phê'])
  })
})

describe('bản đồ và di chuyển', () => {
  it('mọi ô đi được đều nối với nhau, đồ đạc không đè lên tường', () => {
    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        if (isWalkable(x, y)) expect(findPath(SEATS.planner, [x, y]), `${x},${y}`).not.toBeNull()
      }
    }
    const walls = new Set(WALLS.map(String))
    for (const cell of [...DESKS, ...MEETING_TABLE, ...PLANTS]) expect(walls.has(String(cell))).toBe(false)
  })

  it('ngoài lưới thì không có đường', () => {
    for (const cell of [[-1, 2], [WIDTH, 2], [2, HEIGHT]]) expect(findPath(SEATS.planner, cell)).toBeNull()
  })

  it('chờ sếp: đi tới bàn sếp, đứng khoảng 1 giây, rồi đi uống cà phê', () => {
    const walker = createWalker(SEATS.planner)
    walker.state = 'working'
    setStatus(walker, 'planner', { state: 'waiting', to: 'sep' })
    let atBoss = 0
    for (let i = 0; i < 1500; i++) {
      advance(walker, 0.02)
      if (String(walker.pos) === String(HANDOFF_POINTS.sep)) atBoss += 0.02
    }
    expect(atBoss).toBeGreaterThan(0.9)
    expect(atBoss).toBeLessThan(1.1)
    expect(walker.pos).toEqual(COFFEE_SPOTS.planner)
  })

  it('Xem thử: agent đang làm kịp ngồi vào ghế trước khi đổi bước', () => {
    const app = readFileSync(new URL('../App.jsx', import.meta.url), 'utf8')
    const stepSeconds = Number(app.match(/DEMO_MS = (\d+)/)[1]) / 1000
    const walkers = Object.fromEntries(Object.entries(COFFEE_SPOTS).map(([id, c]) => [id, createWalker(c)]))
    const sat = {}
    for (const files of DEMO_STEPS) {
      const { statuses } = inferStage(files)
      for (const [id, walker] of Object.entries(walkers)) {
        setStatus(walker, id, statuses[id])
        for (let t = 0; t < stepSeconds; t += 1 / 60) advance(walker, 1 / 60)
        if (statuses[id].state === 'working') sat[id] ||= String(walker.pos) === String(SEATS[id])
      }
    }
    expect(sat).toEqual({ planner: true, coder: true, tester: true, reviewer: true })
  })
})

describe('sửa lỗi "Xem thử": biên độ dư thời gian', () => {
  const app = readFileSync(new URL('../App.jsx', import.meta.url), 'utf8')
  const demoSeconds = Number(app.match(/DEMO_MS = (\d+)/)[1]) / 1000

  // 60 và 10 khung/giây: máy chậm cũng phải kịp.
  it.each(['planner', 'coder', 'tester', 'reviewer'].flatMap((id) => [[id, 60], [id, 10]]))(
    '%s đi từ điểm cà phê tới ghế ở %i fps còn dư ít nhất 0,2 giây',
    (id, fps) => {
      const walker = createWalker(COFFEE_SPOTS[id])
      setStatus(walker, id, { state: 'working' })
      let frames = 0
      while (walker.path.length && frames < 1000) {
        advance(walker, 1 / fps)
        frames++
      }
      expect(walker.pos).toEqual(SEATS[id])
      expect(demoSeconds - frames / fps).toBeGreaterThanOrEqual(0.2)
    },
  )
})
