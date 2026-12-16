import { house } from './generators/house.js'
import { tree, grass } from './generators/vegetation.js'
import { generate } from './generators/geometry.js'

const generators = { house, tree, grass }
export const assets = {
  residence: { generator: 'house', params: { lift: 0.51, pitch: 1.57, tiles: 40 } },
  bareTree: { generator: 'tree', params: { depth: 7 } },
  tuft: { generator: 'grass', params: { height: 0.5 } },
}

// Retain only prototypes used by the current batch, including while scrubbing sliders.
export function createAssetCache() {
  let cache = new Map()
  return (objects, overrides = {}) => {
    const active = new Map()
    const parts = objects.map((instance) => {
      const { generator, params } = assets[instance.asset]
      const shape = { ...params, ...overrides[instance.asset], ...instance.params }
      const key = JSON.stringify([generator, shape])
      const geometry = active.get(key) ?? cache.get(key) ?? generate(generators[generator], shape)
      active.set(key, geometry)
      return { instance, geometry }
    })
    cache = active
    return parts
  }
}
