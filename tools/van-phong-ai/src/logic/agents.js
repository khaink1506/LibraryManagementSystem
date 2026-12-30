export const AGENTS = [
  { id: 'planner', name: 'Planner', role: 'Planner', color: '#6366f1', next: 'coder' },
  { id: 'coder', name: 'Coder', role: 'Coder', color: '#10b981', next: 'tester' },
  { id: 'tester', name: 'Tester', role: 'Tester', color: '#f59e0b', next: 'reviewer' },
  { id: 'reviewer', name: 'Reviewer', role: 'Reviewer', color: '#ec4899', next: 'sep' },
]

export const BOSS = { id: 'sep', name: 'Sếp', role: 'Sếp', color: '#334155' }

export const nameOf = (id) => [...AGENTS, BOSS].find((a) => a.id === id).name
