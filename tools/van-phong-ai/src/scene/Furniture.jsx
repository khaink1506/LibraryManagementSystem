import {
  COFFEE_MACHINE, COMPUTERS, DESKS, MEETING_CHAIRS, MEETING_TABLE, PLANTS, SEATS, toWorld,
} from '../logic/layout.js'

export function Box({ position, size, color }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}

const At = ({ cell, children }) => <group position={toWorld(cell)}>{children}</group>

// back: hướng đặt tựa lưng theo trục z (-1 hoặc 1).
function Chair({ cell, back }) {
  return (
    <At cell={cell}>
      <Box position={[0, 0.25, 0]} size={[0.55, 0.1, 0.55]} color="#475569" />
      <Box position={[0, 0.55, back * 0.27]} size={[0.55, 0.6, 0.08]} color="#475569" />
      <Box position={[0, 0.1, 0]} size={[0.1, 0.2, 0.1]} color="#1e293b" />
    </At>
  )
}

export default function Furniture() {
  return (
    <>
      {[...DESKS, ...MEETING_TABLE].map((cell) => (
        <At key={String(cell)} cell={cell}>
          <Box position={[0, 0.55, 0]} size={[1, 0.1, 0.8]} color="#b45309" />
          <Box position={[0, 0.25, 0]} size={[0.15, 0.5, 0.6]} color="#78350f" />
        </At>
      ))}
      {COMPUTERS.map((cell) => (
        <At key={String(cell)} cell={cell}>
          <Box position={[0, 0.85, 0]} size={[0.6, 0.38, 0.06]} color="#0f172a" />
          <Box position={[0, 0.64, 0]} size={[0.1, 0.1, 0.1]} color="#0f172a" />
        </At>
      ))}
      {Object.entries(SEATS).map(([id, cell]) => (
        <Chair key={id} cell={cell} back={id === 'sep' ? 1 : -1} />
      ))}
      {MEETING_CHAIRS.map((cell) => (
        <Chair key={String(cell)} cell={cell} back={cell[1] < MEETING_TABLE[0][1] ? -1 : 1} />
      ))}
      <At cell={COFFEE_MACHINE}>
        <Box position={[0, 0.35, 0]} size={[0.8, 0.7, 0.7]} color="#e5e7eb" />
        <Box position={[0, 0.95, 0]} size={[0.5, 0.5, 0.45]} color="#7f1d1d" />
      </At>
      {PLANTS.map((cell) => (
        <At key={String(cell)} cell={cell}>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.25, 0.18, 0.4, 12]} />
            <meshStandardMaterial color="#9a3412" />
          </mesh>
          <mesh position={[0, 0.7, 0]}>
            <sphereGeometry args={[0.38, 12, 12]} />
            <meshStandardMaterial color="#15803d" />
          </mesh>
        </At>
      ))}
    </>
  )
}
