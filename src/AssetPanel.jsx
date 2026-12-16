import { useState } from 'preact/hooks'
import { categories, findAssets } from './inspector'
import { subjects } from './inspect'
import { Choices, Search, Sliders, Section } from './Controls'
import { materials } from './materials'
import { multipliers } from './settings'

export function AssetPanel({ subject, inspect, add, params, set, tree, selected }) {
  const [query, search] = useState('')
  const [category, filter] = useState('全部')
  const [key, pick] = useState(null)
  const parent = tree.nodes.get(selected)?.item
  const destination = parent?.group ?? tree.nodes.get(parent?.parent)?.item.group ?? '场景根目录'
  const presets =
    category === '材质' || category === '全部'
      ? Object.entries(materials)
          .filter(([id, m]) => (m.label + id).includes(query.trim().toLowerCase()))
          .map(([id, m]) => ({ id, name: m.label, category: '材质' }))
      : []
  const results = [...findAssets(category, query), ...presets]
  if (key) {
    const values = params.materials[key] ?? {}
    const update = (v) => set((p) => ({ ...p, mode: 3, materials: { ...p.materials, [key]: v } }))
    return (
      <>
        <button class="backlink" onClick={() => pick(null)}>
          ‹ 材质
        </button>
        <Section
          title={materials[key].label}
          hint="相对全局笔墨的倍率 · 影响所有使用此材质的对象"
          reset={() => update({})}
        >
          <Sliders
            items={multipliers}
            params={{ ...materials[key], ...values }}
            adjust={(k, v) => update({ ...values, [k]: v })}
          />
        </Section>
      </>
    )
  }
  return (
    <>
      <Choices
        options={[...categories, '材质']}
        value={category}
        change={(v) => {
          filter(v)
          search('')
        }}
      />
      <Search label="搜索资产" value={query} change={search} />
      {subject ? (
        <button class="backlink" onClick={() => inspect('')}>
          ‹ 退出单看 · {subjects[subject]}
        </button>
      ) : (
        <small>
          {category === '材质' ? '共享材质预设' : '添加到 ' + destination + ' · 建筑部件使用民居原点'}
        </small>
      )}
      <div>
        {results.map(({ id, name, category }) => (
          <div key={category + id} class="asset-row">
            <span>
              {name}{' '}
              <small>
                {category} · {id}
              </small>
            </span>
            {category === '材质' ? (
              <button onClick={() => pick(id)}>编辑</button>
            ) : (
              <>
                <button aria-pressed={id === subject} aria-label={'单看' + name} onClick={() => inspect(id)}>
                  单看
                </button>

                <button aria-label={'添加' + name} onClick={() => add(id)}>
                  {category === '建筑' ? '＋ 部件' : '＋ 添加'}
                </button>
              </>
            )}
          </div>
        ))}
        {!results.length && <p>没有匹配的资产</p>}
      </div>
    </>
  )
}
