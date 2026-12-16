import { Search, Section, Sliders } from './Controls'
import { environmentControls } from './settings'
import { editorScene, names, exportScene } from './sceneData'

export const camera = Symbol('游戏相机'),
  mountains = Symbol('远山'),
  sun = Symbol('落日')
export const title = (item) => item.group ?? names[item.asset] + ' · ' + item.id

export function SceneTree({ query, search, closed, fold, tree, choose, add, browse, reset, scene, saved }) {
  const matches = (text) => text.toLowerCase().includes(query.trim().toLowerCase())
  function row(node) {
    const { item, children } = node
    const label = title(item)
    const nested = query ? children.map(row).filter(Boolean) : null
    if (query && !matches(label + ' ' + item.id + ' ' + (item.asset ?? '')) && !nested.length) return null
    const open = query || !closed.has(item.id)
    return (
      <div key={item.id}>
        <div class="node">
          {item.group && (
            <button
              aria-label={'展开或收起' + label}
              aria-expanded={!!open}
              onClick={() => {
                const next = new Set(closed)
                if (open) next.add(item.id)
                else next.delete(item.id)
                fold(next)
              }}
            >
              {open ? '▾' : '▸'}
            </button>
          )}
          <button onClick={() => choose(item.id)}>{label}</button>
          <small>{item.group ? children.length + ' 项' : item.asset}</small>
        </div>
        {item.group && open && <div class="branch">{nested ?? children.map(row)}</div>}
      </div>
    )
  }
  const rows = tree.roots.map(row).filter(Boolean)
  const environment = [mountains, sun].filter((key) => matches('环境 ' + key.description))
  return (
    <>
      <div class="toolbar">
        <strong>场景树</strong>
        <button onClick={() => add('group')}>＋ 分组</button>
        <button onClick={browse}>＋ 资产</button>
      </div>
      <Search label="搜索场景" value={query} change={search} />
      <div class="tree">
        {matches('游戏相机') && (
          <div class="node">
            <button onClick={() => choose(camera)}>游戏相机</button>
          </div>
        )}
        {!!environment.length && (
          <details open>
            <summary>环境</summary>
            <div class="branch">
              {environment.map((key) => (
                <div class="node" key={key.description}>
                  <button onClick={() => choose(key)}>{key.description}</button>
                </div>
              ))}
            </div>
          </details>
        )}
        {rows}
        {!rows.length && !environment.length && !matches('游戏相机') && <small>没有匹配的节点</small>}
      </div>
      <div class="download">
        <small>{saved ? '已保存到本机' : '未保存'}</small>
        <button
          onClick={() => {
            if (reset()) {
              search('')
              fold(new Set())
            }
          }}
        >
          恢复发布配置
        </button>
        <button onClick={() => exportScene(scene)}>导出 JSON</button>
      </div>
    </>
  )
}

export function SpecialNode({ selected, choose, scene, set, applyCamera, recallCamera, atGameCamera }) {
  const items = selected === sun ? environmentControls.slice(4) : environmentControls.slice(0, 4)
  return (
    <>
      <button class="backlink" onClick={() => choose(null)}>
        ‹ 场景树{selected !== camera && ' / 环境'}
      </button>
      {selected === camera ? (
        <Section title="游戏相机" hint="在画面中调整编辑视角，再保存为游戏机位。">
          <div class="toolbar">
            <button onClick={recallCamera}>回到游戏机位</button>
            <button disabled={atGameCamera} onClick={applyCamera}>
              设为游戏机位
            </button>
          </div>
          <small>当前游戏机位缩放 {scene.params.zoom.toFixed(2)} ×</small>
        </Section>
      ) : (
        <Section
          title={selected.description}
          hint="仅水墨模式显示 · 调节时切换到水墨"
          reset={() => {
            const initial = editorScene().params
            set((p) => ({ ...p, ...Object.fromEntries(items.map(([k]) => [k, initial[k]])) }))
          }}
        >
          <Sliders
            items={items}
            params={scene.params}
            adjust={(key, value) => set((p) => ({ ...p, mode: 3, [key]: value }))}
          />
        </Section>
      )}
    </>
  )
}
