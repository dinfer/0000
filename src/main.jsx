import { render } from 'preact'
import { useState, useEffect } from 'preact/hooks'
import { Viewport } from './Viewport'
import { DevPanel, Metrics } from './DevPanel'
import { defaults } from './settings'
import './style.css'

function App() {
  const [params, set] = useState(() => {
    try {
      return { ...defaults, ...JSON.parse(localStorage.getItem('moju-v1')) }
    } catch {
      return defaults
    }
  })
  const [open, toggle] = useState(false)
  const [continuous, run] = useState(false)
  const [pinned, pin] = useState(false)
  const [metrics, report] = useState(null)
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem('moju-v1', JSON.stringify(params))
      } catch {}
    }, 250)
    return () => clearTimeout(timer)
  }, [params])
  return (
    <main class={open ? 'editing' : ''}>
      <Viewport {...{ params, set, continuous, report }} />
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
      <DevPanel {...{ open, params, set, metrics, continuous, run, pinned, pin }} />
    </main>
  )
}
render(<App />, document.getElementById('app'))
