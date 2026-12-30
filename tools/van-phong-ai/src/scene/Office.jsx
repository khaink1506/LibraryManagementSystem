import { ContactShadows, Html, MapControls, OrthographicCamera } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AGENTS, BOSS } from '../logic/agents.js'
import { DOORS, HEIGHT, ROOMS, WALLS, WIDTH, toWorld } from '../logic/layout.js'
import Character from './Character.jsx'
import Furniture, { Box } from './Furniture.jsx'
import { tileTexture, woodTexture } from './textures.js'

const WALL_HEIGHT = 0.9
const METAL = { color: '#9ca3af', metalness: 0.8, roughness: 0.3 }
const CARPETS = { meeting: '#7c8ea6', coffee: '#c9906b' }

const wallKeys = new Set(WALLS.map(String))
const hasWall = (x, y) => wallKeys.has(String([x, y]))

// Đoạn tường trong một ô dọc theo một trục: [tâm, dài]. Ô góc cắt bớt phía không nối tiếp.
function span(before, after, corner) {
  const from = !before && corner ? 0 : -0.5
  const to = !after && corner ? 0 : 0.5
  return [(from + to) / 2, to - from]
}

function wallSpans([x, y]) {
  const [left, right, up, down] = [hasWall(x - 1, y), hasWall(x + 1, y), hasWall(x, y - 1), hasWall(x, y + 1)]
  const alongZ = up || down
  const alongX = left || right || !alongZ
  const spans = []
  if (alongX) spans.push({ turn: 0, part: span(left, right, alongZ) })
  // Xoay -90 độ quanh y thì trục x cục bộ trùng trục z.
  if (alongZ) spans.push({ turn: -Math.PI / 2, part: span(up, down, alongX) })
  return spans
}

function Metal({ position, size }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial {...METAL} />
    </mesh>
  )
}

function GlassWall({ cell }) {
  return (
    <group position={toWorld(cell)}>
      {wallSpans(cell).map(({ turn, part: [center, length] }) => (
        <group key={turn} rotation-y={turn}>
          <mesh position={[center, WALL_HEIGHT / 2, 0]}>
            <boxGeometry args={[length, WALL_HEIGHT - 0.05, 0.05]} />
            <meshStandardMaterial color="#a5d8f3" transparent opacity={0.25} depthWrite={false} />
          </mesh>
          <Metal position={[center, WALL_HEIGHT - 0.02, 0]} size={[length, 0.04, 0.06]} />
          <Metal position={[center, 0.03, 0]} size={[length, 0.06, 0.06]} />
          {[-1, 1].map((end) => (
            <Metal key={end} position={[center + (end * length) / 2, WALL_HEIGHT / 2, 0]} size={[0.04, WALL_HEIGHT, 0.04]} />
          ))}
        </group>
      ))}
    </group>
  )
}

function Floor({ y, width, depth, ...material }) {
  return (
    <mesh position={[0, y, 0]} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[width, depth]} />
      <meshStandardMaterial roughness={1} {...material} />
    </mesh>
  )
}

// Chỉnh zoom để văn phòng gần kín khung: nhìn isometric, sàn 21x15 chiếm khoảng 26 x 16 đơn vị.
function FitCamera() {
  const { camera, size } = useThree()
  useEffect(() => {
    camera.zoom = Math.min(size.width / 26, size.height / 15.8)
    camera.updateProjectionMatrix()
  }, [camera, size.width, size.height])
  return null
}

export default function Office({ statuses, selected, onSelect }) {
  // Html của drei đổi phần tử đích sau khi Canvas nối sự kiện và mất nội dung, nên cố định đích.
  const overlay = useRef()
  const tiles = useMemo(() => tileTexture([WIDTH, HEIGHT]), [])
  const woods = useMemo(
    () => Object.fromEntries(ROOMS.filter((r) => !CARPETS[r.id]).map((r) => [r.id, woodTexture([r.w, r.h])])),
    [],
  )

  return (
    <div ref={overlay} className="office">
      <Canvas shadows="percentage" flat onPointerMissed={() => onSelect(null)}>
        <color attach="background" args={['#eef2f6']} />
        <OrthographicCamera makeDefault position={[20, 20, 20]} near={-100} far={200} />
        <FitCamera />
        <MapControls enableRotate={false} minZoom={8} maxZoom={160} />
        <ambientLight color="#fff4e6" intensity={1.9} />
        <directionalLight
          color="#ffe0b2"
          position={[10, 18, 6]}
          intensity={1.7}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-14}
          shadow-camera-right={14}
          shadow-camera-top={14}
          shadow-camera-bottom={-14}
          shadow-bias={-0.0005}
          shadow-radius={4}
        />
        <ContactShadows position={[0, 0.025, 0]} scale={[WIDTH, HEIGHT]} opacity={0.4} blur={2.5} far={2} />

        {/* đế sàn, thấp hơn mặt gạch để không chồng hình */}
        <Box position={[0, -0.11, 0]} size={[WIDTH, 0.2, HEIGHT]} color="#cbc7c0" />
        <Floor y={0} width={WIDTH} depth={HEIGHT} map={tiles} />
        {ROOMS.map((r) => {
          const [x, , z] = toWorld([r.x + (r.w - 1) / 2, r.y + (r.h - 1) / 2])
          return (
            <group key={r.id} position={[x, 0, z]}>
              <Floor y={0.008} width={r.w} depth={r.h} map={woods[r.id]} color={CARPETS[r.id] ?? '#ffffff'} />
              <Html portal={overlay} position={[0, 1.8, -r.h / 2]} center zIndexRange={[1, 0]} wrapperClass="no-pointer" className="room-label">
                {r.label}
              </Html>
            </group>
          )
        })}
        {WALLS.map((cell) => <GlassWall key={String(cell)} cell={cell} />)}
        {DOORS.map((cell) => {
          const [x, , z] = toWorld(cell)
          // Ngưỡng cửa đánh dấu khoảng hở trên tường.
          return <Box key={String(cell)} position={[x, 0.01, z]} size={[1, 0.02, 0.3]} color="#b8a58a" />
        })}
        <Furniture />

        {[...AGENTS, BOSS].map((agent) => (
          <Character
            key={agent.id}
            agent={agent}
            status={statuses[agent.id]}
            selected={selected === agent.id}
            onSelect={onSelect}
            overlay={overlay}
          />
        ))}
      </Canvas>
    </div>
  )
}
