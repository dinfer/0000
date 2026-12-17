import { Search, Section, Sliders } from './Controls'
import { environmentControls } from './settings'
import { market, editorScene, names, exportScene } from './sceneData'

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
  const settings = [camera, mountains, sun].filter((key) =>
    matches('场景设置 ' + (key === camera ? '' : '环境 ') + key.description),
  )
  return (
    <>
      <div class="toolbar">
        <strong>场景树</strong>
        <button onClick={() => add('group')}>＋ 分组</button>
        <button onClick={browse}>＋ 资产</button>
      </div>
      <Search label="搜索场景" value={query} change={search} />
      {!!settings.length && (
        <div class="scene-settings" role="group" aria-label="场景设置">
          <small>场景设置</small>
          {settings.map((key) => (
            <button key={key.description} onClick={() => choose(key)}>
              {key.description}
            </button>
          ))}
        </div>
      )}
      <div class="tree">
        {rows}
        {!rows.length && !settings.length && <small>没有匹配的节点</small>}
      </div>
      <a class="backlink" href={market ? '?scene=village' : '?scene=market'}>
        {market ? '切换至单栋习作' : '切换至雨巷街景'} · 独立草稿
      </a>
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
        ‹ 场景树 / 场景设置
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
          hint={
            selected === sun
              ? '调整落日的高度、方位和大小 · 仅水墨模式显示'
              : '调整整片山景的高度、起伏和浓度 · 仅水墨模式显示'
          }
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
