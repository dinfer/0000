// A zero id is reserved for the background. Each preset multiplies global paint settings.
export const materials = {
  plaster: { id: 1, label: '白墙', wet: 1, ink: 1, grain: 1 },
  tile: { id: 2, label: '屋瓦', wet: 0.72, ink: 1, grain: 0.92 },
  timber: { id: 3, label: '木构', wet: 0.48, ink: 1, grain: 0.85 },
  lattice: { id: 4, label: '窗格', wet: 0.05, ink: 0.84, grain: 0.32 },
  stone: { id: 5, label: '石材', wet: 0.85, ink: 1, grain: 1 },
  bark: { id: 6, label: '树枝', wet: 0.38, ink: 1, grain: 0.84 },
  grass: { id: 7, label: '草丛', wet: 0.8, ink: 1, grain: 1 },
}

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
