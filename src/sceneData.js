import legacy from './scene.json' with { type: 'json' }
import { defaults } from './settings.js'
import { subjects } from './inspect.js'
import { editRoof } from './assets.js'
import { game, gameSchema, cameraSchema, renderSchema } from './config/game.js'

export const names = subjects
const storageKey = 'moju-game-v2'
const base = JSON.stringify(game)
const initial = game.scenes[game.entryScene]

export function editorScene() {
  return {
    params: { ...defaults, ...initial.camera, ...initial.render },
    instances: initial.objects.map(({ model, primitive, ...rest }) => ({
      ...rest,
      asset: model ?? primitive,
    })),
  }
}

function pick(params, schema) {
  return Object.fromEntries(Object.keys(schema.shape).map((k) => [k, params[k]]))
}

export function toGame({ params, instances }) {
  const objects = instances.map(({ asset, ...rest }) =>
    rest.group
      ? rest
      : {
          ...rest,
          [Object.hasOwn(game.models, asset) ? 'model' : 'primitive']: asset,
        },
  )
  const models = { ...game.models }
  if (models.residence) models.residence = editRoof(models.residence, params)
  const materials = Object.fromEntries(
    Object.entries(game.materials).map(([key, v]) => [key, { ...v, ...params.materials?.[key] }]),
  )
  const scene = { camera: pick(params, cameraSchema), render: pick(params, renderSchema), objects }
  return gameSchema.parse({
    ...game,
    models,
    materials,
    scenes: { ...game.scenes, [game.entryScene]: scene },
  })
}

export function migrateV1({ version, params, instances }) {
  if (version !== 1) throw new Error('需要 v1 场景')
  const scene = {
    params: { ...defaults, ...params },
    instances: instances.map(({ yaw = 0, ...item }) => ({ ...item, rotation: [0, yaw, 0] })),
  }
  toGame(scene)
  return scene
}

export function loadScene() {
  try {
    const draft = JSON.parse(localStorage.getItem(storageKey))
    if (draft) {
      if (draft.base === base) {
        toGame(draft.scene)
        return draft.scene
      }
    } else {
      const old = JSON.parse(localStorage.getItem('moju-scene-v1'))
      if (old?.base === JSON.stringify(legacy)) return migrateV1(old.scene)
      const params = !old && JSON.parse(localStorage.getItem('moju-v1'))
      if (params) return migrateV1({ ...legacy, params })
    }
  } catch (error) {
    console.warn('本机草稿不可用，已加载发布配置', error)
  }
  return editorScene()
}

// Keep transient editor state small. Validate at load and export, outside pointer moves.
export function saveScene(scene) {
  localStorage.setItem(storageKey, JSON.stringify({ base, scene }))
}
export function exportScene(scene) {
  const blob = new Blob([JSON.stringify(toGame(scene), null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'game.json'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

export function newInstance(items, asset, source) {
  const prefix = { residence: 'house', bareTree: 'tree', tuft: 'grass' }[asset] ?? asset
  let n = 1
  while (items.some((o) => o.id === prefix + '-' + n)) n++
  const [x, y, z] = source?.position ?? [0, 0, 0]
  const [sx] = source?.scale ?? [1]
  const offset = asset === 'residence' ? 7.6 * sx : 1.2
  const left = x >= 0 ? -offset : offset
  const origin = source ? [x, y, z] : asset === 'residence' ? [0, 0, 0] : [1, 0, 4]
  const candidates = [
    [0, 0],
    [left, 0],
    [-left, 0],
    [0, -offset],
    [0, offset],
    [left, -offset],
    [-left, -offset],
  ]
  const position = candidates
    .map(([dx, dz]) => [origin[0] + dx, origin[1], origin[2] + dz])
    .find(
      ([a, b, c]) =>
        Math.abs(a) <= 20 &&
        Math.abs(c) <= 20 &&
        !items.some(
          (o) =>
            o.asset === asset && Math.hypot(a - o.position[0], b - o.position[1], c - o.position[2]) < 0.1,
        ),
    ) ?? [0, y, (1.2 * n) % 6]
  return { ...source, asset, id: prefix + '-' + n, position }
}

// Horizontal displacement of a point on the XZ plane under an orthographic camera.
export function groundDelta(dx, dy, pixelsPerMetre, { yaw, tilt }) {
  const right = dx / pixelsPerMetre
  const forward = dy / (pixelsPerMetre * Math.max(Math.sin(tilt), 0.12))
  return [right * Math.cos(yaw) + forward * Math.sin(yaw), forward * Math.cos(yaw) - right * Math.sin(yaw)]
}
