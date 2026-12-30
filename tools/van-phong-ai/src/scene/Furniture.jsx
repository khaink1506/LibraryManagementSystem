import {
  COFFEE_MACHINE, COMPUTERS, DESKS, MEETING_CHAIRS, MEETING_TABLE, PLANTS, SEATS, toWorld,
} from '../logic/layout.js'

// Đồ trang trí đặt trong ô tường (không ai đi vào) nên không thêm vào layout.js.
// [ô, lệch vào phòng [x, z], góc quay]
const SHELVES = [
  [[3, 0], [0, 0.28], 0],
  [[8, 0], [0, 0.28], 0],
  [[13, 0], [0, 0.28], 0],
  [[18, 0], [0, 0.28], 0],
  [[20, 10], [-0.28, 0], -Math.PI / 2],
]
const WHITEBOARD = [0, 11]
const SOFA = [11.5, 14]
const BOOK_COLORS = ['#dc2626', '#2563eb', '#f59e0b', '#16a34a', '#7c3aed', '#0d9488']
const WOOD = '#a16207'
const DARK = '#1e293b'
const METAL = '#9ca3af'

export function Box({ position, size, color, rotation }) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}

// top, bottom: bán kính trụ; top = 0 thành hình nón.
function Round({ position, top, bottom = top, height, color, glow }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <cylinderGeometry args={[top, bottom, height, 16]} />
      <meshStandardMaterial color={color} emissive={glow ?? '#000000'} emissiveIntensity={0.5} />
    </mesh>
  )
}

const At = ({ cell, children }) => <group position={toWorld(cell)}>{children}</group>

function Table({ color }) {
  return (
    <>
      <Box position={[0, 0.56, 0]} size={[1, 0.08, 0.8]} color={color} />
      {[-0.43, 0.43].flatMap((x) => [-0.33, 0.33].map((z) => (
        <Box key={`${x},${z}`} position={[x, 0.26, z]} size={[0.06, 0.52, 0.06]} color="#475569" />
      )))}
    </>
  )
}

// facing: phía người ngồi theo trục z (-1 hoặc 1).
function Computer({ facing }) {
  return (
    <>
      <group position={[0, 0.6, -facing * 0.2]} rotation-y={facing > 0 ? 0 : Math.PI}>
        <Box position={[0, 0.01, 0]} size={[0.26, 0.02, 0.18]} color={DARK} />
        <Box position={[0, 0.09, 0]} size={[0.06, 0.16, 0.04]} color={DARK} />
        <Box position={[0, 0.33, 0]} size={[0.64, 0.38, 0.05]} color="#0f172a" />
        <mesh position={[0, 0.33, 0.027]}>
          <planeGeometry args={[0.58, 0.32]} />
          <meshStandardMaterial color="#1e3a5f" emissive="#60a5fa" emissiveIntensity={0.6} />
        </mesh>
      </group>
      <Box position={[-0.05, 0.615, facing * 0.22]} size={[0.46, 0.03, 0.17]} color="#334155" />
      <Round position={[0.34, 0.66, facing * 0.18]} top={0.06} height={0.12} color="#f8fafc" />
    </>
  )
}

function DeskLamp() {
  return (
    <group position={[0.2, 0.6, 0]}>
      <Round position={[0, 0.015, 0]} top={0.11} height={0.03} color={DARK} />
      <Round position={[0, 0.2, 0]} top={0.018} height={0.38} color={METAL} />
      <Box position={[-0.08, 0.39, 0]} size={[0.18, 0.025, 0.025]} color={METAL} />
      <Round position={[-0.18, 0.36, 0]} top={0.05} bottom={0.12} height={0.12} color="#f59e0b" glow="#fbbf24" />
    </group>
  )
}

// back: hướng đặt tựa lưng theo trục z (-1 hoặc 1).
function Chair({ cell, back }) {
  return (
    <At cell={cell}>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} rotation-y={(i * Math.PI * 2) / 5}>
          <Box position={[0, 0.08, 0.14]} size={[0.06, 0.04, 0.28]} color={DARK} />
          <Round position={[0, 0.04, 0.27]} top={0.035} height={0.06} color="#0f172a" />
        </group>
      ))}
      <Round position={[0, 0.22, 0]} top={0.035} height={0.28} color={METAL} />
      <Box position={[0, 0.39, 0]} size={[0.52, 0.1, 0.52]} color="#475569" />
      <Box position={[0, 0.55, back * 0.27]} size={[0.07, 0.32, 0.05]} color={DARK} />
      <Box position={[0, 0.78, back * 0.29]} size={[0.48, 0.46, 0.08]} color="#475569" />
    </At>
  )
}

function Bookshelf() {
  return (
    <>
      <Box position={[0, 0.6, -0.13]} size={[0.95, 1.2, 0.04]} color="#78350f" />
      {[-0.455, 0.455].map((x) => (
        <Box key={x} position={[x, 0.6, 0]} size={[0.05, 1.2, 0.3]} color={WOOD} />
      ))}
      {[0.03, 0.42, 0.81, 1.18].map((y) => (
        <Box key={y} position={[0, y, 0]} size={[0.95, 0.04, 0.3]} color={WOOD} />
      ))}
      {[0.05, 0.44, 0.83].flatMap((y, row) => [0, 1, 2, 3, 4, 5, 6].map((i) => {
        const height = 0.24 + ((i * 7 + row * 3) % 4) * 0.025
        return (
          <Box
            key={`${row},${i}`}
            position={[-0.36 + i * 0.12, y + height / 2, 0.02]}
            size={[0.09, height, 0.22]}
            color={BOOK_COLORS[(i + row * 2) % BOOK_COLORS.length]}
          />
        )
      }))}
    </>
  )
}

function Whiteboard() {
  return (
    <group position={[0.27, 0, 0]} rotation-y={Math.PI / 2}>
      {[-0.7, 0.7].map((x) => (
        <Box key={x} position={[x, 0.45, 0]} size={[0.06, 0.9, 0.06]} color={METAL} />
      ))}
      <Box position={[0, 1.05, 0]} size={[1.7, 0.85, 0.05]} color={METAL} />
      <Box position={[0, 1.05, 0.03]} size={[1.6, 0.75, 0.02]} color="#ffffff" />
      <Box position={[-0.35, 1.25, 0.045]} size={[0.6, 0.035, 0.01]} color="#2563eb" />
      <Box position={[-0.45, 1.1, 0.045]} size={[0.4, 0.035, 0.01]} color="#2563eb" />
      <Box position={[0.3, 0.95, 0.045]} size={[0.55, 0.035, 0.01]} color="#dc2626" rotation={[0, 0, 0.35]} />
      <Box position={[-0.3, 0.85, 0.045]} size={[0.45, 0.035, 0.01]} color="#16a34a" />
    </group>
  )
}

function Sofa() {
  return (
    <group position={[0, 0, -0.15]}>
      <Box position={[0, 0.16, 0]} size={[1.9, 0.2, 0.62]} color="#115e59" />
      {[-0.4, 0.4].map((x) => (
        <Box key={x} position={[x, 0.33, -0.05]} size={[0.78, 0.14, 0.52]} color="#14b8a6" />
      ))}
      <Box position={[0, 0.5, 0.25]} size={[1.9, 0.5, 0.16]} color="#0f766e" />
      {[-0.89, 0.89].map((x) => (
        <Box key={x} position={[x, 0.36, 0]} size={[0.16, 0.3, 0.62]} color="#0f766e" />
      ))}
    </group>
  )
}

function CoffeeMachine() {
  return (
    <>
      <Box position={[0, 0.33, 0]} size={[0.9, 0.66, 0.7]} color="#e5e7eb" />
      <Box position={[0, 0.69, 0]} size={[0.96, 0.06, 0.76]} color="#78350f" />
      {/* vòi và khay quay về phía phòng (-z) */}
      <Box position={[0, 0.97, 0.12]} size={[0.48, 0.5, 0.22]} color="#991b1b" />
      <Box position={[0, 1.16, -0.08]} size={[0.48, 0.12, 0.2]} color="#991b1b" />
      <Round position={[0, 1.07, -0.1]} top={0.03} height={0.08} color={DARK} />
      <Box position={[0, 0.735, -0.1]} size={[0.36, 0.03, 0.24]} color={DARK} />
      <Round position={[0, 0.81, -0.1]} top={0.065} height={0.12} color="#f8fafc" />
    </>
  )
}

function Plant() {
  return (
    <>
      <Round position={[0, 0.18, 0]} top={0.24} bottom={0.17} height={0.36} color="#c2410c" />
      <Round position={[0, 0.46, 0]} top={0.04} height={0.24} color="#78350f" />
      <Round position={[0, 0.66, 0]} top={0} bottom={0.38} height={0.34} color="#166534" />
      <Round position={[0, 0.86, 0]} top={0} bottom={0.3} height={0.32} color="#16a34a" />
      <Round position={[0, 1.06, 0]} top={0} bottom={0.21} height={0.3} color="#4ade80" />
    </>
  )
}

const hasCell = (cells, [x, y]) => cells.some(([cx, cy]) => cx === x && cy === y)

export default function Furniture() {
  const seats = Object.values(SEATS)
  return (
    <>
      {DESKS.map((cell) => (
        <At key={String(cell)} cell={cell}>
          <Table color="#d9a066" />
          {!hasCell(COMPUTERS, cell) && <DeskLamp />}
        </At>
      ))}
      {MEETING_TABLE.map((cell) => (
        <At key={String(cell)} cell={cell}>
          <Table color="#8b5e3c" />
        </At>
      ))}
      {COMPUTERS.map((cell) => (
        <At key={String(cell)} cell={cell}>
          <Computer facing={hasCell(seats, [cell[0], cell[1] - 1]) ? -1 : 1} />
        </At>
      ))}
      {Object.entries(SEATS).map(([id, cell]) => (
        <Chair key={id} cell={cell} back={id === 'sep' ? 1 : -1} />
      ))}
      {MEETING_CHAIRS.map((cell) => (
        <Chair key={String(cell)} cell={cell} back={cell[1] < MEETING_TABLE[0][1] ? -1 : 1} />
      ))}
      {SHELVES.map(([cell, [x, z], turn]) => (
        <At key={String(cell)} cell={cell}>
          <group position={[x, 0, z]} rotation-y={turn}>
            <Bookshelf />
          </group>
        </At>
      ))}
      <At cell={WHITEBOARD}><Whiteboard /></At>
      <At cell={SOFA}><Sofa /></At>
      <At cell={COFFEE_MACHINE}><CoffeeMachine /></At>
      {PLANTS.map((cell) => (
        <At key={String(cell)} cell={cell}>
          <Plant />
        </At>
      ))}
    </>
  )
}
