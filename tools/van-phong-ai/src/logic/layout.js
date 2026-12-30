// Lưới văn phòng: ô [x, y]. Scene 3D và tìm đường cùng đọc từ đây.
export const WIDTH = 21
export const HEIGHT = 15

export const ROOMS = [
  { id: 'planner', label: 'Phòng Planner', x: 1, y: 1, w: 4, h: 4 },
  { id: 'coder', label: 'Phòng Coder', x: 6, y: 1, w: 4, h: 4 },
  { id: 'tester', label: 'Phòng Tester', x: 11, y: 1, w: 4, h: 4 },
  { id: 'reviewer', label: 'Phòng Reviewer', x: 16, y: 1, w: 4, h: 4 },
  { id: 'meeting', label: 'Phòng họp', x: 1, y: 9, w: 8, h: 5 },
  { id: 'coffee', label: 'Góc cà phê', x: 10, y: 9, w: 4, h: 5 },
  { id: 'boss', label: 'Bàn sếp', x: 15, y: 9, w: 5, h: 5 },
]

export const DOORS = [
  [3, 5], [8, 5], [13, 5], [18, 5],
  [4, 8], [5, 8], [11, 8], [12, 8], [17, 8],
]

const key = ([x, y]) => `${x},${y}`
const doorKeys = new Set(DOORS.map(key))

function isWallCell(x, y) {
  if (x === 0 || y === 0 || x === WIDTH - 1 || y === HEIGHT - 1) return true
  if (y === 5 || y === 8) return true
  if (y < 5) return x % 5 === 0
  return y > 8 && (x === 9 || x === 14)
}

export const isWall = (x, y) => isWallCell(x, y) && !doorKeys.has(key([x, y]))

export const WALLS = []
for (let y = 0; y < HEIGHT; y++) {
  for (let x = 0; x < WIDTH; x++) if (isWall(x, y)) WALLS.push([x, y])
}

export const SEATS = {
  planner: [2, 2],
  coder: [7, 2],
  tester: [12, 2],
  reviewer: [17, 2],
  sep: [17, 12],
}

export const HANDOFF_POINTS = {
  planner: [4, 3],
  coder: [9, 3],
  tester: [14, 3],
  reviewer: [19, 3],
  sep: [17, 10],
}

export const COFFEE_SPOTS = {
  planner: [10, 11],
  coder: [11, 12],
  tester: [12, 11],
  reviewer: [13, 12],
}

// Đồ đạc chắn đường. Ghế không chắn vì nhân vật ngồi lên đó.
export const DESKS = [
  [2, 3], [3, 3], [7, 3], [8, 3], [12, 3], [13, 3], [17, 3], [18, 3],
  [16, 11], [17, 11], [18, 11],
]
export const COMPUTERS = [[2, 3], [7, 3], [12, 3], [17, 3], [17, 11]]
export const MEETING_TABLE = [
  [3, 11], [4, 11], [5, 11], [6, 11],
]
export const MEETING_CHAIRS = [
  [3, 10], [4, 10], [5, 10], [6, 10], [3, 12], [4, 12], [5, 12], [6, 12],
]
export const COFFEE_MACHINE = [10, 13]
export const PLANTS = [
  [1, 1], [6, 1], [11, 1], [16, 1],
  [1, 6], [10, 7], [19, 6],
  [1, 13], [8, 13], [13, 13], [19, 13],
]

const blocked = new Set([...DESKS, ...MEETING_TABLE, COFFEE_MACHINE, ...PLANTS].map(key))

export const isWalkable = (x, y) =>
  x >= 0 && y >= 0 && x < WIDTH && y < HEIGHT && !isWall(x, y) && !blocked.has(key([x, y]))

export const toWorld = ([x, y]) => [x - (WIDTH - 1) / 2, 0, y - (HEIGHT - 1) / 2]
