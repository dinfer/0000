import { names, newInstance, exportScene } from './sceneData'

const axes = [
  ['X', -20, 20, 0.05, '米'],
  ['Z', -20, 20, 0.05, '米'],
  ['高度', -3, 8, 0.05, '米'],
  ['朝向', -180, 180, 1, '°'],
  ['大小', 0.1, 3, 0.05, '倍'],
]

export function ScenePanel({ scene, selected, choose, edit, modify, saved, navigate, axis, switchAxis }) {
  const items = scene.instances
  const object = items.find((o) => o.id === selected)
  const [label, min, max, step, unit] = axes[axis]
  const index = [0, 2, 1][axis]
  const size = object?.scale?.[1] ?? 1
  const value =
    axis === 4
      ? size
      : axis === 3
        ? ((object?.rotation?.[1] ?? 0) * 180) / Math.PI
        : (object?.position[index] ?? 0)
  function adjust(next) {
    const v = Math.max(min, Math.min(max, +next.toFixed(3)))
    modify(selected, (o) => {
      if (axis === 3)
        return { ...o, rotation: [o.rotation?.[0] ?? 0, (v * Math.PI) / 180, o.rotation?.[2] ?? 0] }
      if (axis === 4) return { ...o, scale: (o.scale ?? [1, 1, 1]).map((x) => (x * v) / size) }
      return { ...o, position: o.position.map((x, i) => (i === index ? v : x)) }
    })
  }
  function add(asset, source) {
    const item = newInstance(items, asset, source)
    edit((list) => [...list, item], item.id)
    if (asset === 'residence' && items.length) navigate((p) => ({ ...p, zoom: 0.56 }))
    switchAxis(0)
  }
  function remove() {
    if (!confirm('删除所选实例？')) return
    const next = items.filter((o) => o.id !== selected)
    edit(() => next, next[0]?.id)
  }
  return (
    <div class="scene">
      <div class="toolbar">
        <select
          value={selected ?? ''}
          aria-label="场景实例"
          disabled={!items.length}
          onChange={(e) => choose(e.currentTarget.value)}
        >
          {!items.length && <option value="">空场景</option>}
          {items.map((o) => (
            <option key={o.id} value={o.id}>
              {names[o.asset]} {o.id.split('-').at(-1)}
            </option>
          ))}
        </select>
        <select
          aria-label="添加资产"
          value=""
          onChange={(e) => {
            add(e.currentTarget.value)
            e.currentTarget.value = ''
          }}
        >
          <option value="" disabled>
            ＋ 添加
          </option>
          {Object.entries(names).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <button disabled={!object} onClick={() => add(object.asset, object)}>
          复制
        </button>
        <button disabled={!object} class="remove" onClick={remove}>
          删除
        </button>
      </div>
      {object && (
        <>
          <div class="axes">
            {axes.map(([name], i) => (
              <button key={name} aria-pressed={axis === i} onClick={() => switchAxis(i)}>
                {name}
              </button>
            ))}
          </div>
          <div class="adjust">
            <button aria-label="减小" onClick={() => adjust(value - step)}>
              −
            </button>
            <input
              type="range"
              aria-label={label}
              {...{ min, max, step, value }}
              onInput={(e) => adjust(+e.currentTarget.value)}
            />
            <button aria-label="增大" onClick={() => adjust(value + step)}>
              ＋
            </button>
            <output>
              {value.toFixed(axis === 3 ? 0 : 2)}
              {unit}
            </output>
          </div>
          <small>
            {
              [
                '拖物体或红点移位 · 拖空白旋转 · 双指缩放',
                '拖物体或红点移位 · 拖空白旋转 · 双指缩放',
                '上下拖动红点调整高度',
                '沿红环拖动改变朝向',
                '上下拖动红点调整大小',
              ][axis]
            }
          </small>
        </>
      )}
      <div class="download">
        <small>{saved ? '已保存到本机' : '本机未保存，请导出'}</small>
        <button onClick={() => exportScene(scene)}>导出 JSON</button>
      </div>
    </div>
  )
}
