import { describe, expect, it } from 'vitest'
import { AGENTS } from './agents.js'
import { COFFEE_SPOTS, DOORS, HANDOFF_POINTS, ROOMS, SEATS, isWalkable } from './layout.js'

describe('layout', () => {
  it('mỗi phòng agent có cửa', () => {
    for (const { id } of AGENTS) {
      const r = ROOMS.find((room) => room.id === id)
      expect(DOORS.some(([x, y]) => x >= r.x && x < r.x + r.w && (y === r.y - 1 || y === r.y + r.h))).toBe(true)
    }
  })

  it('ghế, điểm cà phê, điểm bàn giao đều đứng được', () => {
    for (const cell of [SEATS, COFFEE_SPOTS, HANDOFF_POINTS].flatMap(Object.values)) {
      expect(isWalkable(...cell), String(cell)).toBe(true)
    }
  })

  it('điểm cà phê không trùng nhau', () => {
    expect(new Set(Object.values(COFFEE_SPOTS).map(String)).size).toBe(AGENTS.length)
  })
})
