import { useState } from 'preact/hooks'
import { categories, findAssets } from './inspector'
import { subjects } from './inspect'
import { Choices } from './Controls'

export function AssetPanel({ subject, inspect, add }) {
  const [query, search] = useState('')
  const [category, filter] = useState('全部')
  const results = findAssets(category, query)
  return (
    <div class="library">
      <input
        type="search"
        aria-label="搜索资产"
        placeholder="搜索名称或 ID"
        value={query}
        onInput={(e) => search(e.currentTarget.value)}
      />
      <Choices options={categories} value={category} change={filter} />
      {subject && (
        <div class="previewing">
          单看 · {subjects[subject]}
          <button onClick={() => inspect('')}>返回场景</button>
        </div>
      )}
      {results.map(({ id, name, category }) => (
        <div key={id} class="asset-row">
          <span>
            {name}{' '}
            <small>
              {category} · {id}
            </small>
          </span>
          <button aria-pressed={id === subject} aria-label={'单看' + name} onClick={() => inspect(id)}>
            单看
          </button>
          <button aria-label={'添加' + name} onClick={() => add(id)}>
            ＋ 添加
          </button>
        </div>
      ))}
      {!results.length && <p>没有匹配的资产</p>}
    </div>
  )
}
