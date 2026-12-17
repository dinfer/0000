import { strategies } from './stress.js'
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

const previews = { 全景: '', 民居: 'residence', 枯树: 'bareTree', 草丛: 'tuft' }
const workloads = { 当前场景: '', '9 栋': 'street9', '49 栋': 'street49' }
const levels = ['自动', '近景', '中景', '远景']
function DetailPanel({ editor, metrics }) {
  const { subject, inspect, params, setLod, navigate } = editor
  const current = Object.keys(previews).find((name) => previews[name] === subject)
  const detail = metrics?.detail
  return (
    <>
      <Section title="街区压测" reset={editor.stress ? editor.resetCamera : undefined}>
        <Choices
          options={Object.keys(workloads)}
          value={Object.keys(workloads).find((k) => workloads[k] === (editor.stress ? subject : ''))}
          change={(name) => inspect(workloads[name])}
        />
        {editor.stress && (
          <>
            <Choices
              options={strategies}
              value={strategies[params.strategy]}
              change={(name) => editor.setStrategy(strategies.indexOf(name))}
            />
            {detail && (
              <div class="lod-summary">
                <div>
                  <span>
                    已提交{' '}
                    <b>
                      {detail.submitted} / {detail.counts.reduce((a, b) => a + b, 0)}
                    </b>
                  </span>
                  <span>
                    绘制 <b>{metrics.draws}</b> 次 · <b>{metrics.triangles.toLocaleString()}</b> 面
                  </span>
                </div>
              </div>
            )}
            <small>每栋含 1 树 3 草 · 独立机位，不写入草稿 · 关闭 Dev 可全屏</small>
          </>
        )}
      </Section>
      <Section
        title={editor.stress ? '街区细节' : '细节层级 · ' + (subjects[subject] ?? '全景')}
        reset={() => setLod(-1)}
      >
        {!editor.stress && (
          <Choices
            options={Object.keys(previews)}
            value={current}
            change={(name) => inspect(previews[name])}
          />
        )}
        <Choices
          options={levels}
          value={levels[params.lod + 1]}
          change={(name) => setLod(levels.indexOf(name) - 1)}
        />
        <Sliders
          items={cameraControls}
          params={params}
          adjust={(key, value) => navigate((p) => ({ ...p, [key]: value }))}
        />
        {detail && (
          <div class="lod-summary">
            <div>
              {detail.counts.map((count, i) => (
                <span key={i} data-active={count > 0}>
                  {levels[i + 1]} <b>{count}</b>
                </span>
              ))}
            </div>

            <div>
              <span>
                对象面数 <b>{detail.faces.toLocaleString()}</b>
              </span>
              <span>
                顶点缓冲 <b>{(detail.bytes / 1048576).toFixed(2)} MiB</b>
              </span>
            </div>
          </div>
        )}
        <small>自动按画面大小分档 · 手动切换保持机位，关闭 Dev 恢复自动</small>
      </Section>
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
          <>
            {' '}
            <DetailPanel editor={editor} metrics={perf.metrics} />
            <Section title="性能统计">
              <Performance {...perf} />
            </Section>
          </>
        )}
      </section>
    </aside>
  )
}
