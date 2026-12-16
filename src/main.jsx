import { render } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { createScene } from './render'
import './style.css'

const view = { yaw: 0.52, tilt: 0.24, zoom: 1 }
const defaults = {
  ...view,
  mode: 3,
  lift: 0.51,
  pitch: 1.57,
  tiles: 40,
  ink: 0.86,
  wet: 0.63,
  paper: 0.88,
  haze: 0.8,
  light: 0.78,
}
const controls = [
  ['lift', '起翘', 0, 0.96],
  ['pitch', '屋高', 0.85, 2.35],
  ['tiles', '瓦垄', 20, 64, 2],
  ['zoom', '缩放', 0.56, 2.35],
  ['ink', '墨线', 0, 2],
  ['wet', '晕染', 0, 1.5],
  ['paper', '纸纹', 0, 2],
  ['haze', '远山', 0, 1],
  ['light', '灯火', 0, 2],
]
const paths = {
  reset: 'M3 11a9 9 0 1 1 2 7 M3 4v7h7',
  eye: 'M2 12Q12 -3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  tune: 'M3 7h5m4 0h9M3 17h10m4 0h4M8 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  close: 'M5 5l14 14M19 5L5 19',
}
function Icon({ name }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="21"
      height="21"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
function App() {
  const [group, tab] = useState(0)
  const canvas = useRef(),
    scene = useRef()
  const [params, set] = useState(() => {
    try {
      return { ...defaults, ...JSON.parse(localStorage.getItem('moju-v1')) }
    } catch {
      return defaults
    }
  })
  const [panel, open] = useState(false),
    [hidden, hide] = useState(false),
    [error, fail] = useState('')
  const update = (patch) => set((old) => ({ ...old, ...patch }))
  useEffect(() => {
    const el = canvas.current
    try {
      scene.current = createScene(el)
    } catch (e) {
      fail(e.message)
      return
    }
    const touches = new Map()
    const distance = () => {
      const [a, b] = touches.values()
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    }
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId)
      touches.set(e.pointerId, e)
    }
    el.onlostpointercapture = (e) => touches.delete(e.pointerId)
    el.onpointermove = (e) => {
      const old = touches.get(e.pointerId)
      if (!old) return
      const before = touches.size === 2 && distance()
      touches.set(e.pointerId, e)
      if (before) {
        const ratio = distance() / before
        set((p) => ({ ...p, zoom: clamp(p.zoom * ratio, 0.56, 2.35) }))
      } else if (touches.size === 1) {
        set((p) => ({
          ...p,
          yaw: p.yaw - (e.clientX - old.clientX) * 0.009,
          tilt: clamp(p.tilt + (e.clientY - old.clientY) * 0.005, 0.02, 1.2),
        }))
      }
    }
    el.onwheel = (e) => set((p) => ({ ...p, zoom: clamp(p.zoom * Math.exp(-e.deltaY * 0.001), 0.56, 2.35) }))
    const resize = () => update({})
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    return () => {
      observer.disconnect()
      scene.current.dispose()
    }
  }, [])
  useEffect(() => {
    scene.current?.update(params)
    const timer = setTimeout(() => {
      try {
        localStorage.setItem('moju-v1', JSON.stringify(params))
      } catch {}
    }, 250)
    return () => clearTimeout(timer)
  }, [params])
  function adjust(key, value) {
    const style = ['ink', 'wet', 'paper', 'haze', 'light'].includes(key)
    const showPaint = style && !(key === 'ink' && params.mode === 1)
    update({ [key]: value, ...(showPaint ? { mode: 3 } : {}) })
  }
  return (
    <main class={panel && !hidden ? 'editing' : ''}>
      <canvas ref={canvas} aria-label="江南民居，拖动旋转，双指缩放" />
      {error && <p>{error}</p>}
      <header>
        {!hidden && (
          <>
            <div class="seal">
              江<br />南
            </div>
            <div>
              <h1>墨居</h1>
              <small>民居习作 · 壹</small>
            </div>
            <button title="复位视角" aria-label="复位视角" onClick={() => update(view)}>
              <Icon name="reset" />
            </button>
          </>
        )}
        <button
          class={hidden ? 'quiet' : ''}
          aria-label={hidden ? '显示界面' : '隐去界面'}
          onClick={() => hide(!hidden)}
        >
          <Icon name="eye" />
        </button>
      </header>
      {!hidden && (
        <footer>
          {panel && (
            <section>
              <div class="heading">
                <button aria-pressed={group === 0} onClick={() => tab(0)}>
                  形制
                </button>
                <button aria-pressed={group === 1} onClick={() => tab(1)}>
                  笔墨
                </button>
                <button onClick={() => set(defaults)}>恢复默认</button>
              </div>
              {(group === 0 ? controls.slice(0, 4) : controls.slice(4)).map(
                ([key, label, min, max, step = 0.01]) => (
                  <label key={key}>
                    {label}
                    <input
                      type="range"
                      min={min}
                      max={max}
                      step={step}
                      value={params[key]}
                      onInput={(e) => adjust(key, +e.currentTarget.value)}
                    />
                    <output>{params[key].toFixed(step === 2 ? 0 : 2)}</output>
                  </label>
                ),
              )}
            </section>
          )}
          <nav>
            {['结构', '线稿', '设色', '水墨'].map((name, i) => (
              <button key={name} aria-pressed={params.mode === i} onClick={() => update({ mode: i })}>
                {name}
              </button>
            ))}
            <button aria-label="调校" aria-expanded={panel} onClick={() => open(!panel)}>
              <Icon name={panel ? 'close' : 'tune'} />
            </button>
          </nav>
        </footer>
      )}
    </main>
  )
}
render(<App />, document.getElementById('app'))
