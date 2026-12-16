import { game } from './config/game.js'
import { materialIds } from './config/materialIds.js'
export const materials = Object.fromEntries(
  Object.entries(materialIds).map(([key, info]) => [key, { ...info, ...game.materials[key] }]),
)
export const materialCount = Object.keys(materials).length + 1
export function paintTable(overrides) {
  const values = Array(materialCount * 3).fill(1)
  for (const [key, preset] of Object.entries(materials)) {
    const { wet, ink, grain } = { ...preset, ...overrides?.[key] }
    const i = preset.id * 3
    values[i] = wet
    values[i + 1] = ink
    values[i + 2] = grain
  }
  return values
}
