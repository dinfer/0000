import { primitives, controls } from './config/primitives.js'
import { game } from './config/game.js'
import { subjects } from './inspect.js'

const catalog = Object.entries(subjects).map(([id, name]) => ({
  id,
  name,
  category: primitives[id]?.category ?? '模型',
}))
export const categories = ['全部', ...new Set(catalog.map((item) => item.category))]
export function findAssets(category, query) {
  const term = query.trim().toLowerCase()
  return catalog.filter(
    (item) =>
      (category === '全部' || item.category === category) &&
      (item.name.includes(term) || item.id.toLowerCase().includes(term)),
  )
}

export function properties(asset) {
  const shared = asset === 'residence' && game.models.residence?.children.some((c) => c.primitive === 'roof')
  const def = primitives[shared ? 'roof' : asset]
  return { shared, items: def ? controls(def.schema.shape) : [], defaults: def?.defaults }
}

export const transforms = {
  position: { name: '位置', unit: 'm', range: [-20, 20, 0.05], initial: 0 },
  rotation: { name: '旋转', unit: '°', range: [-180, 180, 1], initial: 0 },
  scale: { name: '缩放', unit: '×', range: [0.1, 3, 0.01], initial: 1 },
}
export function vectorOf(item, key) {
  const vector = item[key] ?? Array(3).fill(transforms[key].initial)
  return key === 'rotation' ? vector.map((v) => (v * 180) / Math.PI) : vector
}
export function changeAxis(item, key, index, value) {
  const vector = item[key] ?? Array(3).fill(transforms[key].initial)
  return {
    ...item,
    [key]: vector.map((v, i) => (i !== index ? v : key === 'rotation' ? (value * Math.PI) / 180 : value)),
  }
}
