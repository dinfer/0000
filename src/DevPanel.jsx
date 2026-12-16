import { useLayoutEffect, useRef } from 'preact/hooks'
import { Choices, Sliders, Section } from './Controls'
import { AssetPanel } from './AssetPanel'
import { subjects } from './inspect'
import { ScenePanel } from './ScenePanel'
import { cameraControls, inkControls } from './settings'
import { editorScene } from './sceneData'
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

const modes = ['结构', '线稿', '设色', '水墨']
function Rendering({ editor, params, set }) {
  const update = (patch) => set((p) => ({ ...p, ...patch }))
  return (
    <>
      {editor.subject && (
        <button class="backlink" onClick={() => editor.inspect('')}>
          ‹ 退出单看 · {subjects[editor.subject]}
        </button>
      )}
      <Section title="编辑视角" hint="双指平移或缩放 · 游戏机位在场景树中设置" reset={editor.resetCamera}>
        <Sliders
          items={cameraControls}
          params={params}
          adjust={(k, v) => editor.navigate((p) => ({ ...p, [k]: v }))}
        />
      </Section>
      <Choices
        options={modes}
        value={modes[params.mode]}
        change={(v) => update({ mode: modes.indexOf(v) })}
      />
      <Section
        title="全局笔墨"
        hint="材质倍率在资产中调整"
        reset={() => {
          const initial = editorScene().params
          update(Object.fromEntries(inkControls.map(([k]) => [k, initial[k]])))
        }}
      >
        <Sliders
          items={inkControls}
          params={params}
          adjust={(k, v) => update({ [k]: v, mode: k === 'ink' && params.mode === 1 ? 1 : 3 })}
        />
      </Section>
    </>
  )
}
export function DevPanel({ open, tab, select, editor, params, set, ...perf }) {
  const panel = useRef()
  useLayoutEffect(() => {
    if (panel.current && tab === '场景') panel.current.scrollTop = 0
  }, [editor.selected, tab, open])
  if (!open) return null
  return (
    <aside id="tools" aria-label="开发工具">
      <nav>
        <Choices primary options={['场景', '资产', '渲染', '性能']} value={tab} change={select} />
      </nav>
      <section key={tab} ref={panel}>
        {tab === '场景' && <ScenePanel {...editor} browse={() => select('资产')} />}
        {tab === '资产' && (
          <AssetPanel
            {...editor}
            add={(asset) => {
              editor.add(asset)
              select('场景')
            }}
          />
        )}
        {tab === '渲染' && <Rendering {...{ editor, params, set }} />}
        {tab === '性能' && (
          <Section title="性能统计">
            <Performance {...perf} />
          </Section>
        )}
      </section>
    </aside>
  )
}
