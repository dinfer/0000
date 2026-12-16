import { subjects } from './inspect'
import { ScenePanel } from './ScenePanel'
import { materials } from './materials'
import { useState } from 'preact/hooks'
import {
  shapeControls,
  cameraControls,
  inkControls,
  environmentControls,
  environmentDefaults,
} from './settings'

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

function Environment({ params, update }) {
  const [sun, showSun] = useState(false)
  return (
    <>
      <div class="axes sky">
        <button aria-pressed={!sun} onClick={() => showSun(false)}>
          远山
        </button>
        <button aria-pressed={sun} onClick={() => showSun(true)}>
          落日
        </button>
        <button onClick={() => update(environmentDefaults)}>重置环境</button>
      </div>
      <Sliders
        items={sun ? environmentControls.slice(4) : environmentControls.slice(0, 4)}
        params={params}
        adjust={(key, value) => update({ mode: 3, [key]: value })}
      />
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
        {['视图', '场景', '环境', '形制', '笔墨', '材质', '性能'].map((name) => (
          <button key={name} aria-pressed={tab === name} onClick={() => select(name)}>
            {name}
          </button>
        ))}
      </nav>
      <section key={tab}>
        {tab === '场景' && <ScenePanel {...editor} />}
        {tab === '视图' && (
          <>
            <div class="inspect-row">
              <select
                aria-label="查看对象"
                value={editor.subject}
                onChange={(e) => editor.inspect(e.currentTarget.value)}
              >
                <option value="">完整场景</option>
                {Object.entries(subjects).map(([key, name]) => (
                  <option key={key} value={key}>
                    单看 · {name}
                  </option>
                ))}
              </select>
              <button onClick={editor.resetCamera}>复位视角</button>
              <button
                onClick={() => {
                  editor.resetArt()
                  editor.resetCamera()
                }}
              >
                恢复默认
              </button>
            </div>
            <div class="modes">
              {['结构', '线稿', '设色', '水墨'].map((name, i) => (
                <button key={name} aria-pressed={params.mode === i} onClick={() => update({ mode: i })}>
                  {name}
                </button>
              ))}
            </div>
            <Sliders
              items={cameraControls}
              params={params}
              adjust={(key, value) => editor.navigate((p) => ({ ...p, [key]: value }))}
            />
            {!editor.subject && (
              <div class="actions camera-actions">
                <button onClick={editor.recallCamera}>回到游戏机位</button>
                <button aria-label="设为游戏机位" disabled={editor.atGameCamera} onClick={editor.applyCamera}>
                  {editor.atGameCamera ? '已是游戏机位' : '设为游戏机位'}
                </button>
              </div>
            )}
            <small>
              {editor.subject
                ? '自动取景 · 只预览当前部件，退出请选完整场景'
                : '双指平移或缩放 · 关闭 Dev 查看游戏机位'}
            </small>
          </>
        )}
        {tab === '环境' && <Environment {...{ params, update }} />}
        {tab === '形制' && <Sliders items={shapeControls} {...{ params, adjust }} />}
        {tab === '笔墨' && <Sliders items={inkControls} {...{ params, adjust }} />}
        {tab === '材质' && <MaterialControls {...{ params, update }} />}
        {tab === '性能' && <Performance {...perf} />}
      </section>
    </aside>
  )
}
