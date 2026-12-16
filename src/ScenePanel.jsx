import { names, exportScene } from './sceneData'
import { Choices, Sliders } from './Controls'
import { transforms, vectorOf, changeAxis, properties } from './inspector'

function TransformFields({ object, field, modify }) {
  const {
    name,
    unit,
    range: [min, max, step],
  } = transforms[field]
  const values = vectorOf(object, field)
  return (
    <>
      {values.map((value, i) => {
        const label = 'XYZ'[i]
        const adjust = (v) =>
          modify(object.id, (o) => changeAxis(o, field, i, Math.max(min, Math.min(max, +v.toFixed(4)))))
        return (
          <div class="adjust" key={field + i}>
            <b>{label}</b>
            <button aria-label={'减小' + name + label} onClick={() => adjust(value - step)}>
              −
            </button>
            <input
              type="range"
              aria-label={name + label}
              {...{ min, max, step, value }}
              onInput={(e) => adjust(+e.currentTarget.value)}
            />
            <button aria-label={'增大' + name + label} onClick={() => adjust(value + step)}>
              ＋
            </button>
            <output>
              {value.toFixed(field === 'rotation' ? 0 : 2)}
              {unit}
            </output>
          </div>
        )
      })}
      {field === 'position' ? (
        <div class="hint">
          <small>拖物体沿地面移动 · 点空白取消</small>
        </div>
      ) : (
        <small>{field === 'rotation' ? '拖红环绕 Y 轴旋转' : '上下拖红点等比缩放'}</small>
      )}
    </>
  )
}

function Parameters({ object, modify, scene, set }) {
  const { shared, items, defaults } = properties(object.asset)
  if (!items.length) return <p>此对象仅支持变换</p>
  const params = shared ? scene.params : { ...defaults, ...object.params }
  function adjust(key, value) {
    if (shared) set((p) => ({ ...p, [key]: value }))
    else modify(object.id, (o) => ({ ...o, params: { ...o.params, [key]: value } }))
  }
  return (
    <>
      <small>{shared ? '共用模型 · 修改屋顶和山墙会影响全部民居' : '实例参数 · 仅影响 ' + object.id}</small>
      <Sliders {...{ items, params, adjust }} />
    </>
  )
}

const fields = {
  ...Object.fromEntries(Object.entries(transforms).map(([key, v]) => [v.name, key])),
  参数: 'params',
}
export function ScenePanel(props) {
  const { scene, selected, choose, edit, saved, axis, switchAxis, browse, add } = props
  const items = scene.instances
  const object = items.find((o) => o.id === selected)
  const field = axis === 'height' ? 'position' : axis
  function remove() {
    if (!confirm('删除所选实例？')) return
    const next = items.filter((o) => o.id !== selected)
    edit(() => next, next[0]?.id)
  }
  return (
    <div class="scene">
      <div class="toolbar">
        <select
          aria-label="场景实例"
          value={selected ?? ''}
          onChange={(e) => choose(e.currentTarget.value || undefined)}
        >
          <option value="">未选择</option>
          {items.map((o) => (
            <option key={o.id} value={o.id}>
              {names[o.asset]} · {o.id}
            </option>
          ))}
        </select>
        <button onClick={browse}>＋ 添加</button>
        <button disabled={!object} onClick={() => add(object.asset, object)}>
          复制
        </button>
        <button disabled={!object} class="remove" onClick={remove}>
          删除
        </button>
      </div>
      {object ? (
        <>
          <Choices
            options={Object.keys(fields)}
            value={transforms[field]?.name ?? '参数'}
            change={(name) => switchAxis(fields[name])}
          />
          {axis === 'params' ? (
            <Parameters {...props} object={object} />
          ) : (
            <TransformFields {...props} field={field} object={object} />
          )}
        </>
      ) : (
        <p>{items.length ? '点选画面中的物体，或从列表选择实例。' : '场景为空，请从资产中添加对象。'}</p>
      )}
      <div class="download">
        {object && field === 'position' && (
          <button
            aria-pressed={axis === 'height'}
            onClick={() => switchAxis(axis === 'height' ? 'position' : 'height')}
          >
            {axis === 'height' ? '红点升降' : '红点平移'}
          </button>
        )}
        <small>{saved ? '已保存到本机' : '本机未保存，请导出'}</small>
        <button onClick={() => exportScene(scene)}>导出 JSON</button>
      </div>
    </div>
  )
}
