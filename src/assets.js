import { house } from './generators/house.js'
import { tree, grass } from './generators/vegetation.js'
import { generate } from './generators/geometry.js'

const generators = { house, tree, grass }
export const assets = {
  residence: { generator: 'house', params: { lift: 0.51, pitch: 1.57, tiles: 40 } },
  bareTree: { generator: 'tree', params: { depth: 7 } },
  tuft: { generator: 'grass', params: { height: 0.5 } },
}

// Local +Z faces the street. Positions are metres, yaw is in radians.
export const instances = [
  { id: 'house-1', asset: 'residence', position: [0, 0, 0] },
  { id: 'tree-1', asset: 'bareTree', position: [-3.72, 0, 2.25] },
  ...[
    [-3.4, 2.65, 0.54],
    [-3, 2.63, 0.36],
    [2.65, 2.64, 0.42],
    [3.14, 2.61, 0.61],
    [3.59, 1.82, 0.44],
    [3.56, -1.64, 0.55],
    [-1.54, 2.74, 0.27],
  ].map(([x, z, h], i) => ({
    id: 'grass-' + i,
    asset: 'tuft',
    position: [x, 0, z],
    scale: [h * 2, h * 2, 1],
  })),
]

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
