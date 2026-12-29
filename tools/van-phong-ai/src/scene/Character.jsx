import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { COFFEE_SPOTS, SEATS, toWorld } from '../logic/layout.js'
import { describeStatus } from '../logic/stage.js'
import { advance, createWalker, setStatus } from '../logic/walker.js'

const DOT_COLORS = { working: '#16a34a', handoff: '#2563eb', waiting: '#f59e0b', idle: '#94a3b8' }
const SKIN = '#fcd9b8'
const SIDES = [-1, 1]

function Part({ position, size, color }) {
  return (
    <mesh position={position} castShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}

function Ball({ position, radius, color }) {
  return (
    <mesh position={position} castShadow>
      <sphereGeometry args={[radius, 16, 12]} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}

// status không có với Sếp: Sếp ngồi cố định ở bàn.
export default function Character({ agent, status, selected, onSelect, overlay }) {
  const group = useRef()
  const body = useRef()
  const arms = useRef([])
  const legs = useRef([])
  const [walker] = useState(() => createWalker(status ? COFFEE_SPOTS[agent.id] : SEATS[agent.id]))
  const state = status?.state
  const to = status?.to

  useEffect(() => {
    if (state) setStatus(walker, agent.id, { state, to })
  }, [walker, agent.id, state, to])

  useFrame(({ clock }, delta) => {
    const heading = advance(walker, delta)
    const [x, , z] = toWorld(walker.pos)
    group.current.position.set(x, 0, z)
    const sitting = !walker.path.length && (!status || state === 'working')
    // Ngồi thì quay về phía bàn.
    if (sitting) group.current.rotation.y = status ? 0 : Math.PI
    else if (heading !== null) group.current.rotation.y = heading
    // Ngồi thì nhích về phía bàn để tay với tới bàn phím.
    body.current.position.set(0, sitting ? 0.04 : 0, sitting ? 0.15 : 0)

    const t = clock.elapsedTime
    const swing = heading !== null ? Math.sin(t * 12) * 0.6 : 0
    SIDES.forEach((side, i) => {
      arms.current[i].rotation.x = sitting ? -1.2 + Math.sin(t * 20 + i * Math.PI) * 0.1 : -side * swing
      legs.current[i].rotation.x = sitting ? -Math.PI / 2 : side * swing
    })
  })

  const select = (event) => {
    event.stopPropagation()
    onSelect(agent.id)
  }

  // 4 chỗ uống cà phê sát nhau nên đẩy thẻ sang hai bên cho khỏi che nhau.
  const spot = COFFEE_SPOTS[agent.id]
  const nudge = state === 'idle' ? { marginLeft: spot[0] < 11.5 ? -40 : 40, marginTop: spot[1] < 12 ? -10 : 0 } : { margin: 0 }

  return (
    <group ref={group} position={toWorld(walker.pos)}>
      <group ref={body} onClick={select}>
        {SIDES.map((side, i) => (
          <group key={side} ref={(node) => { legs.current[i] = node }} position={[side * 0.1, 0.5, 0]}>
            <Part position={[0, -0.22, 0]} size={[0.14, 0.44, 0.15]} color="#334155" />
            <Part position={[0, -0.46, 0.04]} size={[0.15, 0.08, 0.22]} color="#1e293b" />
          </group>
        ))}
        <mesh position={[0, 0.73, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.21, 0.48, 16]} />
          <meshStandardMaterial color={agent.color} />
        </mesh>
        {SIDES.map((side, i) => (
          <group key={side} ref={(node) => { arms.current[i] = node }} position={[side * 0.25, 0.92, 0]}>
            <Part position={[0, -0.17, 0]} size={[0.1, 0.36, 0.11]} color={agent.color} />
            <Ball position={[0, -0.39, 0]} radius={0.065} color={SKIN} />
          </group>
        ))}
        <Ball position={[0, 1.18, 0]} radius={0.22} color={SKIN} />
        <mesh position={[0, 1.21, -0.02]} rotation-x={-0.45} castShadow>
          <sphereGeometry args={[0.24, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#3f2a1d" />
        </mesh>
        {SIDES.map((side) => (
          <Ball key={side} position={[side * 0.08, 1.18, 0.205]} radius={0.032} color="#111827" />
        ))}
      </group>
      <Html
        portal={overlay}
        position={[0, 1.75, 0]}
        center
        zIndexRange={selected ? [30, 20] : [10, 5]}
        wrapperClass="no-pointer"
        style={nudge}
        className={selected ? 'tag selected' : 'tag'}
      >
        <span className="dot" style={{ background: DOT_COLORS[state ?? 'working'] }} />
        <strong>{agent.name}</strong>
        <div>{status ? describeStatus(status) : 'Đang ở bàn sếp'}</div>
        {selected && <div>Vai trò: {agent.role}</div>}
      </Html>
    </group>
  )
}
