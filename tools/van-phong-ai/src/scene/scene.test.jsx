// Kiểm thử phần scene không cần WebGL: gọi component như hàm, hoặc render ra chuỗi với fiber/drei giả.
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { AGENTS, BOSS } from '../logic/agents.js'
import { DEMO_STEPS } from '../logic/demo.js'
import {
  COMPUTERS, DESKS, DOORS, HEIGHT, MEETING_CHAIRS, PLANTS, ROOMS, SEATS, WALLS, WIDTH, isWalkable, toWorld,
} from '../logic/layout.js'
import { inferStage } from '../logic/stage.js'
import Character from './Character.jsx'
import Furniture from './Furniture.jsx'
import Office from './Office.jsx'
import { tileTexture, woodTexture } from './textures.js'

const three = vi.hoisted(() => ({ camera: null, size: null }))

vi.mock('react', async (original) => ({ ...(await original()), useEffect: (fn) => { fn() } }))
vi.mock('@react-three/fiber', () => ({
  useFrame: () => {},
  useThree: () => three,
  Canvas: ({ children, shadows, flat }) => <canvas-mock data-shadows={shadows} data-flat={String(flat)}>{children}</canvas-mock>,
}))
vi.mock('@react-three/drei', () => ({
  Html: ({ children, className, wrapperClass, style }) => (
    <div className={wrapperClass}><div className={className} style={style}>{children}</div></div>
  ),
  ContactShadows: () => <contact-shadows />,
  MapControls: ({ minZoom, maxZoom }) => <map-controls data-min={minZoom} data-max={maxZoom} />,
  OrthographicCamera: () => null,
}))

const draws = []
beforeAll(() => {
  three.camera = { zoom: 1, updateProjectionMatrix: vi.fn() }
  three.size = { width: 1366, height: 700 }
  vi.stubGlobal('document', {
    createElement: () => ({
      getContext: () => ({ fillRect: (...rect) => draws.push(rect) }),
    }),
  })
  // react-dom/server cảnh báo về thẻ three.js (mesh, group...), không liên quan.
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterAll(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

// Trải cây element của Furniture (các component không dùng hook) thành mesh trong toạ độ thế giới.
function meshes(node, frame = { x: 0, y: 0, z: 0, turn: 0 }, out = []) {
  if (Array.isArray(node)) node.forEach((child) => meshes(child, frame, out))
  else if (node?.props) {
    const { type, props } = node
    if (typeof type === 'function') return meshes(type(props), frame, out)
    let next = frame
    if (type === 'group' || type === 'mesh') {
      const [px, py, pz] = props.position ?? [0, 0, 0]
      const c = Math.cos(frame.turn)
      const s = Math.sin(frame.turn)
      next = {
        x: frame.x + px * c + pz * s,
        y: frame.y + py,
        z: frame.z - px * s + pz * c,
        turn: frame.turn + (props['rotation-y'] ?? props.rotation?.[1] ?? 0),
      }
    }
    if (type === 'mesh') {
      const [geometry, material] = [props.children].flat()
      const a = geometry.props.args
      const r = geometry.type === 'cylinderGeometry' ? Math.max(a[0], a[1]) : 0
      const [w, d] = r ? [2 * r, 2 * r] : [a[0], a[2] ?? 0]
      const c = Math.abs(Math.cos(next.turn))
      const s = Math.abs(Math.sin(next.turn))
      out.push({ ...next, w: w * c + d * s, d: w * s + d * c, color: material.props.color })
    } else meshes(props.children, next, out)
  }
  return out
}

const near = (mesh, cell, radius = 0.5) => {
  const [x, , z] = toWorld(cell)
  return Math.abs(mesh.x - x) < radius && Math.abs(mesh.z - z) < radius
}

describe('Furniture: không lấn ô đi được', () => {
  const all = meshes(<Furniture />)
  const chairs = [...Object.values(SEATS), ...MEETING_CHAIRS]

  it('mọi khối (trừ ghế) nằm gọn trên ô tường hoặc ô đã chắn', () => {
    const bad = []
    for (const m of all) {
      if (chairs.some((cell) => near(m, cell))) continue
      for (let x = 0; x < WIDTH; x++) {
        for (let y = 0; y < HEIGHT; y++) {
          if (!isWalkable(x, y)) continue
          const [wx, , wz] = toWorld([x, y])
          const overlapX = (m.w + 1) / 2 - Math.abs(m.x - wx)
          const overlapZ = (m.d + 1) / 2 - Math.abs(m.z - wz)
          if (overlapX > 0.01 && overlapZ > 0.01) bad.push(`[${x},${y}] ${m.color}`)
        }
      }
    }
    expect(bad).toEqual([])
  })

  it('không có khối nào ra ngoài sàn', () => {
    for (const m of all) {
      expect(Math.abs(m.x) + m.w / 2).toBeLessThanOrEqual(WIDTH / 2)
      expect(Math.abs(m.z) + m.d / 2).toBeLessThanOrEqual(HEIGHT / 2)
    }
  })

  it('bàn phím phía người ngồi, màn hình phía đối diện', () => {
    for (const cell of COMPUTERS) {
      const seat = Object.values(SEATS).find(([x, y]) => x === cell[0] && Math.abs(y - cell[1]) === 1)
      const facing = seat[1] - cell[1]
      const [, , z] = toWorld(cell)
      const here = all.filter((m) => near(m, cell))
      expect((here.find((m) => m.color === '#334155').z - z) * facing).toBeGreaterThan(0)
      expect((here.find((m) => m.color === '#1e3a5f').z - z) * facing).toBeLessThan(0)
    }
  })

  it('có đèn bàn trên đúng các bàn không có máy tính', () => {
    const lamps = all.filter((m) => m.color === '#f59e0b' && m.w === 0.24 && m.d === 0.24) // chao đèn; sách cùng màu có kích thước khác
    const bare = DESKS.filter((d) => !COMPUTERS.some((c) => String(c) === String(d)))
    expect(lamps).toHaveLength(bare.length)
    for (const cell of bare) expect(lamps.some((m) => near(m, cell))).toBe(true)
  })

  it('cây có 3 tầng lá', () => {
    for (const cell of PLANTS) {
      const leaves = all.filter((m) => near(m, cell) && ['#166534', '#16a34a', '#4ade80'].includes(m.color))
      expect(leaves).toHaveLength(3)
    }
  })
})

const draw = (props) => renderToStaticMarkup(<Character overlay={{}} onSelect={() => {}} selected={false} {...props} />)
const coder = AGENTS[1]
const dotOf = (html) => html.match(/class="dot" style="background:(#\w+)"/)?.[1]

describe('Character', () => {
  it('mỗi người một màu áo và thân lấy đúng agent.color', () => {
    const everyone = [...AGENTS, BOSS]
    expect(new Set(everyone.map((a) => a.color)).size).toBe(everyone.length)
    for (const agent of everyone) {
      expect(draw({ agent })).toContain(`<meshStandardMaterial color="${agent.color}">`)
    }
  })

  it('màu chấm theo trạng thái', () => {
    const colors = { working: '#16a34a', handoff: '#2563eb', waiting: '#f59e0b', idle: '#94a3b8' }
    for (const [state, color] of Object.entries(colors)) {
      expect(dotOf(draw({ agent: coder, status: { state, to: 'tester' } }))).toBe(color)
    }
  })

  it('mọi trạng thái mà inferStage sinh ra đều có màu chấm (kể cả chưa chọn thư mục, thư mục rỗng)', () => {
    for (const files of [null, {}, ...DEMO_STEPS]) {
      for (const [id, status] of Object.entries(inferStage(files).statuses)) {
        expect(dotOf(draw({ agent: AGENTS.find((a) => a.id === id), status })), status.state).toBeDefined()
      }
    }
  })

  it('thẻ tên luôn hiện, chỉ thêm vai trò khi được chọn', () => {
    const plain = draw({ agent: coder, status: { state: 'idle' } })
    expect(plain).toContain('<strong>Coder</strong>')
    expect(plain).toContain('class="no-pointer"')
    expect(plain).not.toContain('Vai trò')
    const picked = draw({ agent: coder, status: { state: 'idle' }, selected: true })
    expect(picked).toContain('class="tag selected"')
    expect(picked).toContain('Vai trò: Coder')
  })

  it('Sếp không có status: chấm xanh lá, "Đang ở bàn sếp"', () => {
    const html = draw({ agent: BOSS })
    expect(dotOf(html)).toBe('#16a34a')
    expect(html).toContain('Đang ở bàn sếp')
  })

  it('có 2 mắt, đầu, tóc, 2 tay, 2 chân', () => {
    const html = draw({ agent: coder })
    expect(html.match(/color="#111827"/g)).toHaveLength(2)
    expect(html.match(/color="#fcd9b8"/g)).toHaveLength(3) // đầu + 2 bàn tay
    expect(html.match(/color="#3f2a1d"/g)).toHaveLength(1)
    expect(html.match(/color="#334155"/g)).toHaveLength(2) // ống chân
  })
})

describe('textures', () => {
  it.each([
    ['gỗ', woodTexture, [4, 4]],
    ['gạch', tileTexture, [WIDTH, HEIGHT]],
  ])('%s: lặp theo số ô, sRGB, vẽ trong canvas 256', (_, make, repeat) => {
    draws.length = 0
    const texture = make(repeat)
    expect([texture.repeat.x, texture.repeat.y]).toEqual(repeat)
    expect([texture.wrapS, texture.wrapT]).toEqual([1000, 1000]) // RepeatWrapping
    expect(texture.colorSpace).toBe('srgb')
    expect(texture.image.width).toBe(256)
    expect(draws.length).toBeGreaterThan(0)
    for (const [x, y, w, h] of draws) {
      expect(x >= 0 && y >= 0 && x < 256 && y < 256 && w > 0 && h > 0).toBe(true)
    }
  })

  it('lỗi: canvas không cấp được context 2D thì ném lỗi', () => {
    const real = document.createElement
    document.createElement = () => ({ getContext: () => null })
    try {
      expect(() => woodTexture([1, 1])).toThrow(TypeError)
    } finally {
      document.createElement = real
    }
  })
})

describe('Office', () => {
  const render = () => renderToStaticMarkup(<Office statuses={inferStage(null).statuses} selected={null} onSelect={() => {}} />)

  it('bật bóng, đủ tên phòng, thẻ tên và một tấm tường kính cho mỗi ô tường', () => {
    const html = render()
    expect(html).toContain('data-shadows="percentage"')
    expect(html).toContain('<contact-shadows>')
    for (const room of ROOMS) expect(html).toContain(`>${room.label}<`)
    expect(html.match(/class="tag"/g)).toHaveLength(AGENTS.length + 1)
    const glass = html.match(/color="#a5d8f3"/g).length
    const groups = WALLS.filter((c) => html.includes(`<group position="${toWorld(c)}">`))
    expect(groups).toHaveLength(WALLS.length)
    expect(glass).toBeGreaterThanOrEqual(WALLS.length)
    expect(DOORS.some((d) => WALLS.some((w) => String(w) === String(d)))).toBe(false)
  })

  it.each([
    ['1366x700', 1366, 700],
    ['rất hẹp', 320, 900],
    ['rất rộng', 3440, 600],
  ])('camera %s: zoom để văn phòng vừa khung và nằm trong giới hạn MapControls', (_, width, height) => {
    three.size = { width, height }
    const html = render()
    expect(three.camera.zoom).toBeCloseTo(Math.min(width / 26, height / 15.8))
    expect(three.camera.updateProjectionMatrix).toHaveBeenCalled()
    const [, min, max] = html.match(/data-min="(\d+)" data-max="(\d+)"/)
    expect(three.camera.zoom).toBeGreaterThanOrEqual(Number(min))
    expect(three.camera.zoom).toBeLessThanOrEqual(Number(max))
  })
})

describe('App.css', () => {
  it('thẻ tên nền trắng bo tròn, lớp no-pointer không chặn chuột, bỏ .card', () => {
    const css = readFileSync(new URL('../App.css', import.meta.url), 'utf8')
    expect(css).toMatch(/\.tag \{[^}]*background: #fff;[^}]*border-radius/)
    expect(css).toMatch(/\.no-pointer \{[^}]*pointer-events: none/)
    expect(css).toMatch(/\.room-label \{[^}]*font-weight: 700/)
    expect(css).not.toContain('.card')
  })
})
