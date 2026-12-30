import { expect, it } from 'vitest'
import { DEMO_STEPS } from './demo.js'
import { inferStage } from './stage.js'

it('kịch bản xem thử đi đúng chuỗi', () => {
  const actors = DEMO_STEPS.map((files) => {
    const entries = Object.entries(inferStage(files).statuses)
    return entries.find(([, s]) => s.state === 'working')?.[0] ?? entries.find(([, s]) => s.to === 'sep')?.[1].to
  })
  expect(actors.filter((a, i) => a !== actors[i - 1])).toEqual(['planner', 'coder', 'tester', 'reviewer', 'sep'])
})
