import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { COFFEE_SPOTS, SEATS, toWorld } from '../logic/layout.js'
import { describeStatus } from '../logic/stage.js'
import { advance, createWalker, setStatus } from '../logic/walker.js'

// status không có với Sếp: Sếp ngồi cố định ở bàn.
export default function Character({ agent, status, selected, onSelect }) {
  const group = useRef()
  const body = useRef()
  const [walker] = useState(() => createWalker(status ? COFFEE_SPOTS[agent.id] : SEATS[agent.id]))
  const state = status?.state
  const to = status?.to

  useEffect(() => {
    if (state) setStatus(walker, agent.id, { state, to })
  }, [walker, agent.id, state, to])

  useFrame((_, delta) => {
    const heading = advance(walker, delta)
    const [x, , z] = toWorld(walker.pos)
    group.current.position.set(x, 0, z)
    const sitting = !walker.path.length && (!status || state === 'working')
    // Ngồi thì quay về phía bàn.
    if (sitting) group.current.rotation.y = status ? 0 : Math.PI
    else if (heading !== null) group.current.rotation.y = heading
    body.current.position.y = sitting ? 0.1 : 0
  })

  const select = (event) => {
    event.stopPropagation()
    onSelect(agent.id)
  }

  return (
    <group ref={group} position={toWorld(walker.pos)}>
      <group ref={body} onClick={select}>
        <mesh position={[0, 0.55, 0]}>
          <cylinderGeometry args={[0.2, 0.28, 0.65, 12]} />
          <meshStandardMaterial color={agent.color} />
        </mesh>
        <mesh position={[0, 1.1, 0]}>
          <sphereGeometry args={[0.23, 16, 16]} />
          <meshStandardMaterial color="#fcd9b8" />
        </mesh>
        {/* mũi, để thấy hướng quay mặt */}
        <mesh position={[0, 1.08, 0.23]}>
          <boxGeometry args={[0.08, 0.08, 0.08]} />
          <meshStandardMaterial color="#c2855a" />
        </mesh>
      </group>
      {selected && (
        <Html position={[0, 1.8, 0]} center zIndexRange={[10, 5]} className="card">
          <strong>{agent.name}</strong>
          <div>Vai trò: {agent.role}</div>
          <div>Trạng thái: {status ? describeStatus(status) : 'Đang ở bàn sếp'}</div>
        </Html>
      )}
    </group>
  )
}
