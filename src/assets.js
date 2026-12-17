import { game } from './config/game.js'
import { primitives } from './config/primitives.js'
import { paintCoordinates } from './paintCoordinates.js'
import { batch } from './batch.js'

// The legacy shape panel edits the first roof and its matching gables.
export const roofDefaults =
  game.models.residence?.children.find((c) => c.primitive === 'roof')?.params ?? primitives.roof.defaults
export function editRoof(model, shape) {
  if (!model) return model
  const roof = model.children.find((c) => c.primitive === 'roof')
  return {
    ...model,
    children: model.children.map((child) => {
      if (child !== roof && child.primitive !== 'walls') return child
      const params = { ...child.params }
      for (const key of Object.keys(params)) {
        if (shape[key] !== undefined && (child === roof || params[key] === roof?.params[key]))
          params[key] = shape[key]
      }
      return { ...child, params }
    }),
  }
}

function build(asset, params, lod) {
  const model = game.models[asset]
  if (!Object.hasOwn(game.models, asset)) {
    const def = primitives[asset]
    return def.generate(def.schema.parse(params), lod)
  }
  const { children } = asset === 'residence' ? editRoof(model, params) : model
  return batch(
    children.map((instance) => ({
      instance,
      geometry: primitives[instance.primitive].generate(instance.params, lod),
    })),
  )
}

// Retain only prototypes used by the current batch, including while scrubbing sliders.
export function createAssetCache() {
  let cache = new Map()
  return (objects, overrides = {}, levels = []) => {
    const active = new Map()
    const parts = objects.map((instance, i) => {
      const { asset, params } = instance
      const shape = { ...overrides[asset], ...params }
      const key = JSON.stringify([asset, shape])
      // Retain up to three lazily generated levels only for active shapes.
      const variants = active.get(key) ?? cache.get(key) ?? []
      const level = levels[i] ?? 0
      const geometry = (variants[level] ??= build(asset, shape, level))
      geometry.paintCoord ??= paintCoordinates(geometry)
      active.set(key, variants)
      return { instance, geometry }
    })
    cache = active
    return parts
  }
}
