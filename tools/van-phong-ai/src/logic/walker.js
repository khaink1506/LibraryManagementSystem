import { COFFEE_SPOTS, HANDOFF_POINTS, SEATS } from './layout.js'
import { findPath } from './pathfinding.js'

const SPEED = 6.5 // ô mỗi giây
const HANDOFF_PAUSE = 1 // giây

const same = (a, b) => a[0] === b[0] && a[1] === b[1]

// path gồm các ô [x, y] và số giây đứng chờ.
export const createWalker = (cell) => ({ pos: [...cell], path: [], end: cell, state: 'idle' })

export function setStatus(walker, id, { state, to }) {
  const end = state === 'working' ? SEATS[id] : COFFEE_SPOTS[id]
  const via = walker.state === 'working' && to ? HANDOFF_POINTS[to] : null
  walker.state = state
  if (!via && same(end, walker.end)) return
  walker.end = end
  // Đang đi giữa hai ô thì đi nốt tới ô kế tiếp để không cắt góc tường.
  const start = Array.isArray(walker.path[0]) ? walker.path[0] : walker.pos
  walker.path = via
    ? [...findPath(start, via), HANDOFF_PAUSE, ...findPath(via, end)]
    : findPath(start, end)
}

// Đi tiếp dt giây. Trả hướng quay mặt (radian) nếu có di chuyển, ngược lại null.
export function advance(walker, dt) {
  let step = SPEED * dt
  let heading = null
  while (walker.path.length) {
    const next = walker.path[0]
    if (!Array.isArray(next)) {
      walker.path[0] -= dt
      if (walker.path[0] <= 0) walker.path.shift()
      break
    }
    const dx = next[0] - walker.pos[0]
    const dy = next[1] - walker.pos[1]
    const dist = Math.hypot(dx, dy)
    if (dist > 0) heading = Math.atan2(dx, dy)
    if (dist > step) {
      walker.pos[0] += (dx / dist) * step
      walker.pos[1] += (dy / dist) * step
      break
    }
    walker.pos = [...next]
    walker.path.shift()
    step -= dist
  }
  return heading
}
