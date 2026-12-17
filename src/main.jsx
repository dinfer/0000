import { render } from 'preact'
import { useState } from 'preact/hooks'
import { Viewport } from './Viewport'
import { DevPanel, Metrics } from './DevPanel'
import { useEditor } from './useEditor'
import './style.css'

function App() {
  const [tab, selectTab] = useState(location.hash.startsWith('#inspect=street') ? '性能' : '场景')
  const [open, toggle] = useState(false)
  const [continuous, run] = useState(false)
  const [pinned, pin] = useState(false)
  const [metrics, report] = useState(null)
  const editor = useEditor(open, tab)
  const { params, set, history, dispatch, subject, inspect } = editor
  const select = (name) => {
    if (subject && (name === '场景' || (editor.stress && name !== '性能'))) inspect('')
    selectTab(name)
  }
  return (
    <main
      class={open ? 'editing' : ''}
      onPointerDownCapture={editor.begin}
      onPointerUpCapture={editor.end}
      onPointerCancelCapture={editor.end}
    >
      <Viewport {...editor} continuous={continuous} report={report} />
      <header>
        {open && !editor.stress && (
          <div class="history">
            <button disabled={!history.past.length} onClick={() => dispatch({ type: 'undo' })}>
              ↶ 撤销
            </button>
            <button disabled={!history.future.length} onClick={() => dispatch({ type: 'redo' })}>
              ↷ 重做
            </button>
          </div>
        )}
        {subject && !open && (
          <button class="dev back" onClick={() => inspect('')}>
            返回场景
          </button>
        )}
        {(pinned || continuous) && (
          <div class="stats-overlay">
            <Metrics {...{ metrics, continuous }} />
          </div>
        )}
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
