import { useEffect, useState } from 'react'
import { DEMO_STEPS } from './logic/demo.js'
import { readHandoff } from './logic/readHandoff.js'
import { inferStage } from './logic/stage.js'
import Office from './scene/Office.jsx'

const POLL_MS = 1500
const DEMO_MS = 3500
const canPickFolder = 'showDirectoryPicker' in window

export default function App() {
  const [dir, setDir] = useState(null)
  const [folderFiles, setFolderFiles] = useState(null)
  const [demoIndex, setDemoIndex] = useState(null)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const playing = demoIndex !== null

  useEffect(() => {
    if (!dir || playing) return
    let stopped = false
    let busy = false
    const poll = async () => {
      if (busy) return
      busy = true
      try {
        const files = await readHandoff(dir)
        if (!stopped) {
          setFolderFiles(files)
          setError('')
        }
      } catch (e) {
        if (!stopped) setError(`Không đọc được thư mục (${e.message}). Hãy chọn lại.`)
      } finally {
        busy = false
      }
    }
    poll()
    const timer = setInterval(poll, POLL_MS)
    return () => {
      stopped = true
      clearInterval(timer)
    }
  }, [dir, playing])

  useEffect(() => {
    if (demoIndex === null) return
    const next = demoIndex + 1 < DEMO_STEPS.length ? demoIndex + 1 : null
    const timer = setTimeout(() => setDemoIndex(next), DEMO_MS)
    return () => clearTimeout(timer)
  }, [demoIndex])

  const pickFolder = async () => {
    try {
      const handle = await window.showDirectoryPicker({ mode: 'read' })
      setFolderFiles(null)
      setError('')
      setDemoIndex(null)
      setDir(handle)
    } catch (e) {
      if (e.name !== 'AbortError') setError(`Không chọn được thư mục (${e.message}).`)
    }
  }

  const { step, statuses } = inferStage(playing ? DEMO_STEPS[demoIndex] : folderFiles)
  const source = playing ? 'Xem thử' : dir ? `Thư mục: ${dir.name}` : 'Chưa chọn thư mục'

  return (
    <>
      <header className="toolbar">
        <button onClick={pickFolder} disabled={!canPickFolder}>Chọn thư mục dự án</button>
        <button onClick={() => setDemoIndex(0)} disabled={playing}>Xem thử</button>
        <span role="status">{source} | {step}</span>
        {!canPickFolder && <span className="error">Trình duyệt không đọc được thư mục, hãy dùng Chrome hoặc Edge.</span>}
        {error && <span className="error" role="alert">{error}</span>}
      </header>
      <main>
        <Office statuses={statuses} selected={selected} onSelect={setSelected} />
      </main>
    </>
  )
}
