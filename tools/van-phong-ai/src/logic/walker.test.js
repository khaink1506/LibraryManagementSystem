import { expect, it } from 'vitest'
import { COFFEE_SPOTS, HANDOFF_POINTS, SEATS, isWall } from './layout.js'
import { advance, createWalker, setStatus } from './walker.js'

function run(walker, seconds) {
  const visited = []
  for (let t = 0; t < seconds; t += 0.05) {
    advance(walker, 0.05)
    expect(isWall(Math.round(walker.pos[0]), Math.round(walker.pos[1]))).toBe(false)
    visited.push(String(walker.pos))
  }
  return visited
}

it('về ghế, bàn giao rồi đi uống cà phê; đọc lại không đổi đường', () => {
  const walker = createWalker(COFFEE_SPOTS.planner)
  setStatus(walker, 'planner', { state: 'working' })
  run(walker, 10)
  expect(walker.pos).toEqual(SEATS.planner)

  setStatus(walker, 'planner', { state: 'handoff', to: 'coder' })
  run(walker, 0.3)
  const path = walker.path
  setStatus(walker, 'planner', { state: 'handoff', to: 'coder' })
  setStatus(walker, 'planner', { state: 'idle' })
  expect(walker.path).toBe(path)
  expect(run(walker, 15)).toContain(String(HANDOFF_POINTS.coder))
  expect(walker.pos).toEqual(COFFEE_SPOTS.planner)
})

it('đổi đích giữa chừng vẫn không xuyên tường', () => {
  const walker = createWalker(COFFEE_SPOTS.coder)
  setStatus(walker, 'coder', { state: 'working' })
  run(walker, 0.63)
  setStatus(walker, 'coder', { state: 'idle' })
  run(walker, 10)
  expect(walker.pos).toEqual(COFFEE_SPOTS.coder)
})
