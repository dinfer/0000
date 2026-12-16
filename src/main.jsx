import { render } from 'preact'
import { useState, useEffect } from 'preact/hooks'
import { Viewport } from './Viewport'
import { DevPanel, Metrics } from './DevPanel'
import { loadScene, saveScene } from './sceneData'
import './style.css'

function App() {
  const [scene, change] = useState(loadScene)
  const { params, instances } = scene
  const set = (next) => change((s) => ({ ...s, params: typeof next === 'function' ? next(s.params) : next }))
  const [selected, choose] = useState(instances[0]?.id)
  const [tab, select] = useState('视图')
  const [saved, status] = useState(false)
  const edit = (fn) => change((s) => ({ ...s, instances: fn(s.instances) }))
  const modify = (id, fn) => edit((items) => items.map((o) => (o.id === id ? fn(o) : o)))
  const editor = { scene, selected, choose, edit, modify, saved }
  const [open, toggle] = useState(false)
  const [continuous, run] = useState(false)
  const [pinned, pin] = useState(false)
  const [metrics, report] = useState(null)
  const editing = open && tab === '场景'
  useEffect(() => {
    try {
      saveScene(scene)
      status(true)
    } catch {
      status(false)
    }
  }, [scene])
  return (
    <main class={open ? 'editing' : ''}>
      <Viewport {...{ params, set, continuous, report, instances, editing, selected, choose, modify }} />
      <header>
        {(pinned || continuous) && <Metrics {...{ metrics, continuous }} />}
        <button class="dev" aria-expanded={open} aria-controls="tools" onClick={() => toggle(!open)}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
          >
            <path
              d={
                open
                  ? 'M5 5l14 14M19 5L5 19'
                  : 'M3 7h5m4 0h9M3 17h10m4 0h4M8 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0'
              }
            />
          </svg>
          Dev
        </button>
      </header>
      <DevPanel {...{ open, tab, select, editor, params, set, metrics, continuous, run, pinned, pin }} />
    </main>
  )
}
render(<App />, document.getElementById('app'))
