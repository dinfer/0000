import { ScenePanel } from './ScenePanel'
import { materials } from './materials'
import { useState } from 'preact/hooks'
import { shapeControls, cameraControls, inkControls, defaults, view } from './settings'

export function Metrics({ metrics, continuous }) {
  const { fps, ms, triangles, draws } = metrics || {}
  return (
    <div class="metrics">
      <span>
        FPS <b>{continuous ? (fps?.toFixed(1) ?? '…') : '按需'}</b>
      </span>
      <span>
        帧间隔 <b>{continuous && ms ? ms.toFixed(1) + ' ms' : '—'}</b>
      </span>
      <span>
        Draw calls <b>{draws ?? '—'}</b>
      </span>
      <span>
        三角面 <b>{triangles?.toLocaleString() ?? '—'}</b>
      </span>
    </div>
  )
}

function Sliders({ items, params, adjust }) {
  return items.map(([key, label, min, max, step = 0.01]) => (
    <label key={key}>
      {label}
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={params[key]}
        onInput={(e) => adjust(key, +e.currentTarget.value)}
      />
      <output>{params[key].toFixed(step === 2 ? 0 : 2)}</output>
    </label>
  ))
}

const multipliers = [
  ['wet', '晕染', 0, 1.5],
  ['ink', '墨线', 0, 1.5],
  ['grain', '颗粒', 0, 1.5],
]

function MaterialControls({ params, update }) {
  const [key, select] = useState('lattice')
  const values = params.materials[key] ?? {}
  function apply(next) {
    update({ mode: 3, materials: { ...params.materials, [key]: next } })
  }
  return (
    <>
      <div class="material">
        <select aria-label="材质类型" value={key} onChange={(e) => select(e.currentTarget.value)}>
          {Object.entries(materials).map(([id, m]) => (
            <option key={id} value={id}>
              {m.label}
            </option>
          ))}
        </select>
        <small>相对全局倍率</small>
        <button onClick={() => apply({})}>重置此项</button>
      </div>
      <Sliders
        items={multipliers}
        params={{ ...materials[key], ...values }}
        adjust={(name, value) => apply({ ...values, [name]: value })}
      />
    </>
  )
}

function Performance({ metrics, continuous, run, pinned, pin }) {
  return (
    <>
      <Metrics {...{ metrics, continuous }} />
      <label>
        悬浮统计
        <input type="checkbox" checked={pinned} onChange={(e) => pin(e.currentTarget.checked)} />
      </label>
      <label>
        连续渲染测试
        <input type="checkbox" checked={continuous} onChange={(e) => run(e.currentTarget.checked)} />
      </label>
      <small>按需模式显示最近一帧的提交量，含背景和后处理。连续渲染时每半秒更新帧率。</small>
    </>
  )
}

export function DevPanel({ open, tab, select, editor, params, set, ...perf }) {
  if (!open) return null
  const update = (patch) => set((p) => ({ ...p, ...patch }))
  function adjust(key, value) {
    const paint = tab === '笔墨' && !(key === 'ink' && params.mode === 1)
    update({ [key]: value, ...(paint ? { mode: 3 } : {}) })
  }
  return (
    <aside id="tools" aria-label="开发工具">
      <nav>
        {['视图', '场景', '形制', '笔墨', '材质', '性能'].map((name) => (
          <button key={name} aria-pressed={tab === name} onClick={() => select(name)}>
            {name}
          </button>
        ))}
      </nav>
      <section key={tab}>
        {tab === '场景' && <ScenePanel {...editor} set={set} />}
        {tab === '视图' && (
          <>
            <div class="modes">
              {['结构', '线稿', '设色', '水墨'].map((name, i) => (
                <button key={name} aria-pressed={params.mode === i} onClick={() => update({ mode: i })}>
                  {name}
                </button>
              ))}
            </div>
            <Sliders items={cameraControls} {...{ params, adjust }} />
            <div class="actions">
              <button onClick={() => update(view)}>复位视角</button>
              <button onClick={() => set(defaults)}>恢复默认</button>
            </div>
          </>
        )}
        {tab === '形制' && <Sliders items={shapeControls} {...{ params, adjust }} />}
        {tab === '笔墨' && <Sliders items={inkControls} {...{ params, adjust }} />}
        {tab === '材质' && <MaterialControls {...{ params, update }} />}
        {tab === '性能' && <Performance {...perf} />}
      </section>
    </aside>
  )
}
