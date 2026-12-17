import { useState } from 'preact/hooks'
import { SceneTree, SpecialNode, title } from './SceneTree'
import { reparent } from './hierarchy'
import { Choices, Sliders, Section, Search } from './Controls'
import { properties } from './inspector'
import { ScaleLock, TransformFields } from './TransformFields'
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

const tools = { 摆放: 'place', 移动: 'position', 旋转: 'rotation', 缩放: 'scale' }
const tips = {
  place: '拖中心或物体平移 · 绿环转向 · 箭头升降 · 红块等比缩放',
  position: '沿世界轴移动 · 拖中心沿地面平移',
  rotation: '拖动彩环旋转 · 红 X、绿 Y、蓝 Z',
  scale: '沿局部轴缩放 · 拖中心等比缩放',
}

function Inspector(props) {
  const { tree, node, choose, add, edit, modify, browse, axis, switchAxis, locked, toggle } = props
  const { item, ancestors, children } = node
  const [moving, move] = useState(false)
  const [query, search] = useState('')
  const descendants = tree.order.filter((w) => w.ancestors.includes(item.id))
  const targets = tree.order.filter(
    (o) => o.group && o.id !== item.id && !o.ancestors.includes(item.id) && title(o).includes(query.trim()),
  )
  function relocate(parent) {
    try {
      const next = reparent(tree, item.id, parent)
      modify(item.id, () => next)
      move(false)
    } catch (error) {
      alert(error.message)
    }
  }
  function remove() {
    if (
      !confirm(
        '删除 ' +
          title(item) +
          (descendants.length ? ' 及其 ' + descendants.length + ' 个子节点' : '') +
          '？',
      )
    )
      return
    const ids = new Set([item.id, ...descendants.map((o) => o.id)])
    edit((items) => items.filter((o) => !ids.has(o.id)), item.parent ?? null)
  }
  if (moving)
    return (
      <>
        <button class="backlink" onClick={() => move(false)}>
          ‹ {title(item)}
        </button>
        <Section title="移入分组" hint="保持世界位置、旋转和大小">
          <Search label="搜索分组" value={query} change={search} />
          <button disabled={!item.parent} onClick={() => relocate(undefined)}>
            场景根目录
          </button>
          {targets.map((o) => (
            <button key={o.id} disabled={o.id === item.parent} onClick={() => relocate(o.id)}>
              {title(o)} · {o.id}
            </button>
          ))}
        </Section>
      </>
    )
  return (
    <>
      {ancestors.length > 0 && (
        <div class="path">
          <button onClick={() => choose(null)}>‹ 场景树</button>
          {ancestors.map((id) => (
            <button key={id} onClick={() => choose(id)}>
              / {tree.nodes.get(id).item.group}
            </button>
          ))}
        </div>
      )}
      <div class="toolbar">
        {!ancestors.length && (
          <button class="backlink" onClick={() => choose(null)}>
            ‹ 场景树
          </button>
        )}
        <strong>{title(item)}</strong>
        <button onClick={() => move(true)}>移入</button>
        <button onClick={() => add(item.asset, item)}>复制</button>
        <button class="remove" onClick={remove}>
          删除
        </button>
      </div>
      <Choices
        options={Object.keys(tools)}
        value={Object.keys(tools).find((k) => tools[k] === axis)}
        change={(name) => switchAxis(tools[name])}
      />
      <small>{tips[axis]}</small>
      <div>
        {['position', 'rotation', 'scale'].map((field) => (
          <TransformFields key={field} object={item} {...{ field, modify, locked }} />
        ))}
      </div>
      <ScaleLock {...{ locked, toggle }} />
      {item.group ? (
        <Section title="组内对象" hint="点选子项进入编辑 · 变换使用父组局部坐标">
          <label>
            组名
            <input
              key={item.id + item.group}
              defaultValue={item.group}
              onChange={(e) => {
                const group = e.currentTarget.value.trim()
                if (group) modify(item.id, (o) => ({ ...o, group }))
                else e.currentTarget.value = item.group
              }}
            />
          </label>
          <div class="toolbar">
            <button onClick={() => add('group')}>＋ 子组</button>
            <button onClick={browse}>＋ 资产</button>
          </div>
          {children.map((c) => (
            <button key={c.item.id} onClick={() => choose(c.item.id)}>
              {title(c.item)}
            </button>
          ))}
        </Section>
      ) : (
        properties(item.asset).items.length > 0 && (
          <Section title="参数">
            <Parameters {...props} object={item} />
          </Section>
        )
      )}
    </>
  )
}
export function ScenePanel(props) {
  const [locked, toggle] = useState(true)
  const [query, search] = useState('')
  const [closed, fold] = useState(
    () => new Set(props.tree.roots.filter((n) => n.children.length > 5).map((n) => n.item.id)),
  )
  const node = props.tree.nodes.get(props.selected)
  return (
    <div class="scene">
      {typeof props.selected === 'symbol' ? (
        <SpecialNode {...props} />
      ) : node ? (
        <Inspector key={node.item.id} {...props} {...{ node, locked, toggle }} />
      ) : (
        <SceneTree {...props} {...{ query, search, closed, fold }} />
      )}
    </div>
  )
}
