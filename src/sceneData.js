import seed from './scene.json' with { type: 'json' }
import { defaults } from './settings.js'

export const names = { residence: '民居', bareTree: '枯树', tuft: '草丛' }
const storageKey = 'moju-scene-v1'
// A new published composition supersedes drafts based on the previous composition.
const base = JSON.stringify(seed)
export function loadScene() {
  let source = seed
  try {
    const draft = JSON.parse(localStorage.getItem(storageKey))
    if (draft?.base === base) source = draft.scene
    else if (!draft && !Object.keys(seed.params).length) {
      source = { ...seed, params: JSON.parse(localStorage.getItem('moju-v1')) ?? {} }
    }
  } catch {}
  return { ...source, params: { ...defaults, ...source.params } }
}

export function saveScene(scene) {
  localStorage.setItem(storageKey, JSON.stringify({ base, scene }))
}
export function exportScene(scene) {
  const blob = new Blob([JSON.stringify(scene, null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'moju-scene.json'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

export function newInstance(items, asset, source) {
  const prefix = { residence: 'house', bareTree: 'tree', tuft: 'grass' }[asset]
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
