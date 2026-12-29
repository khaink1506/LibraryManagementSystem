import { Html, MapControls, OrthographicCamera } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useRef } from 'react'
import { AGENTS, BOSS } from '../logic/agents.js'
import { DOORS, HEIGHT, ROOMS, WALLS, WIDTH, toWorld } from '../logic/layout.js'
import Character from './Character.jsx'
import Furniture, { Box } from './Furniture.jsx'

const WALL_HEIGHT = 0.8

export default function Office({ statuses, selected, onSelect }) {
  // Html của drei đổi phần tử đích sau khi Canvas nối sự kiện và mất nội dung, nên cố định đích.
  const overlay = useRef()

  return (
    <div ref={overlay} className="office">
      <Canvas onPointerMissed={() => onSelect(null)}>
        <OrthographicCamera makeDefault position={[20, 20, 20]} zoom={35} near={-100} far={200} />
        <MapControls enableRotate={false} minZoom={15} maxZoom={90} />
        <ambientLight intensity={1.3} />
        <directionalLight position={[8, 20, 4]} intensity={1.6} />

        <Box position={[0, -0.1, 0]} size={[WIDTH, 0.2, HEIGHT]} color="#d6d3d1" />
        {ROOMS.map((r) => {
          const [x, , z] = toWorld([r.x + (r.w - 1) / 2, r.y + (r.h - 1) / 2])
          return (
            <group key={r.id} position={[x, 0, z]}>
              <Box position={[0, 0.005, 0]} size={[r.w, 0.01, r.h]} color={r.id === 'coffee' ? '#e7d3b8' : '#e2e8f0'} />
              <Html portal={overlay} position={[0, 1.8, -r.h / 2]} center zIndexRange={[1, 0]} className="room-label">
                {r.label}
              </Html>
            </group>
          )
        })}
        {WALLS.map((cell) => {
          const [x, , z] = toWorld(cell)
          return <Box key={String(cell)} position={[x, WALL_HEIGHT / 2, z]} size={[1, WALL_HEIGHT, 1]} color="#94a3b8" />
        })}
        {DOORS.map((cell) => {
          const [x, , z] = toWorld(cell)
          // Ngưỡng cửa đánh dấu khoảng hở trên tường.
          return <Box key={String(cell)} position={[x, 0.01, z]} size={[1, 0.02, 1]} color="#a16207" />
        })}
        <Furniture />

        {[...AGENTS, BOSS].map((agent) => (
          <Character
            key={agent.id}
            agent={agent}
            status={statuses[agent.id]}
            selected={selected === agent.id}
            onSelect={onSelect}
          />
        ))}
      </Canvas>
    </div>
  )
}
