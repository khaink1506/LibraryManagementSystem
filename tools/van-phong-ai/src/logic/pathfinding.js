import { isWalkable } from './layout.js'

// BFS 4 hướng. Trả mảng ô từ đầu tới đích (gồm cả hai), hoặc null.
export function findPath(from, to, walkable = isWalkable) {
  if (!walkable(...from) || !walkable(...to)) return null
  const prev = new Map([[String(from), null]])
  const queue = [from]
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i]
    if (cell[0] === to[0] && cell[1] === to[1]) {
      const path = []
      for (let c = cell; c; c = prev.get(String(c))) path.unshift(c)
      return path
    }
    const [x, y] = cell
    for (const next of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (!prev.has(String(next)) && walkable(...next)) {
        prev.set(String(next), cell)
        queue.push(next)
      }
    }
  }
  return null
}
