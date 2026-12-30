import { describe, expect, it } from 'vitest'
import { COFFEE_SPOTS, DOORS, HANDOFF_POINTS, SEATS, isWall } from './layout.js'
import { findPath } from './pathfinding.js'

const targets = [...Object.values(COFFEE_SPOTS), ...Object.values(HANDOFF_POINTS), SEATS.sep]

describe('findPath', () => {
  it('đi được từ mọi ghế tới mọi đích, từng ô một, không xuyên tường', () => {
    for (const seat of Object.values(SEATS)) {
      for (const target of targets) {
        const path = findPath(seat, target)
        expect(path, `${seat} -> ${target}`).not.toBeNull()
        expect(path[0]).toEqual(seat)
        expect(path.at(-1)).toEqual(target)
        path.forEach(([x, y], i) => {
          expect(isWall(x, y)).toBe(false)
          if (i) expect(Math.abs(x - path[i - 1][0]) + Math.abs(y - path[i - 1][1])).toBe(1)
        })
      }
    }
  })

  it('trả null khi đích là tường hoặc bị bao kín', () => {
    expect(findPath(SEATS.planner, [0, 0])).toBeNull()
    const enclosed = (x, y) => x >= 0 && x < 5 && y >= 0 && y < 5 && Math.abs(x - 2) + Math.abs(y - 2) !== 1
    expect(findPath([0, 0], [2, 2], enclosed)).toBeNull()
  })

  it('sang phòng khác phải qua cửa', () => {
    const doors = findPath(SEATS.planner, SEATS.coder).filter((c) => DOORS.some((d) => String(d) === String(c)))
    expect(doors).toEqual([[3, 5], [8, 5]])
  })
})
