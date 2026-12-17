import { ink, beam, wood } from './palette.js'
export function openings(use, { part } = {}, lod) {
  const { box } = use('lattice')
  if (part === 'window') return lattice(0, 4.24, 1.48, 1.27, 0xffbc58)
  // Compensate for the dark area lost when grouping thin mullions.
  function pane(color) {
    const gain = [1, 0.82, 0.62][lod]
    return [16, 8, 0].reduce((sum, shift) => sum | (Math.round(((color >> shift) & 255) * gain) << shift), 0)
  }
  for (const side of [-1, 1]) {
    const x = side * 3
    for (const z of [-1.16, 0.64]) {
      box(beam, x, 3.98, z, 0.12, 1.03, 0.6)
      box(pane(0xb89566), x + side * 0.07, 3.98, z, 0.04, 0.87, 0.46)
      if (lod < 2)
        for (let k = lod ? 0 : -1; k <= (lod ? 0 : 1); k++)
          box(ink, x + side * 0.1, 3.98, z + k * 0.115, 0.04, 0.9, 0.035)
      box(ink, x, 3.44, z, 0.43, 0.085, 0.78)
    }
  }
  function lattice(x, y, w, h, light) {
    box(beam, x, y, 1.55, w, h, 0.15)
    box(pane(light), x, y, 1.64, w - 0.13, h - 0.15, 0.03)
    if (lod) {
      const count = lod === 2 ? 1 : w < 1 ? 3 : 5
      for (let i = 1; i <= count; i++)
        box(beam, x + w * (i / (count + 1) - 0.5), y, 1.674, lod === 2 ? 0.095 : 0.055, h, 0.055)
      if (lod === 1) for (const t of [-0.32, 0.32]) box(beam, x, y + h * t, 1.68, w, 0.06, 0.055)
    } else {
      for (let i = -4; i <= 4; i++)
        box(i % 3 ? beam : wood, x + (i * w) / 10, y, 1.674, i % 3 ? 0.03 : 0.06, h, 0.055)
      for (const t of [-0.38, -0.26, 0.26, 0.38]) box(beam, x, y + h * t, 1.68, w, 0.042, 0.055)
    }
    box(ink, x, y - h / 2, 1.66, w + 0.13, 0.085, 0.26)
  }
  for (const x of [-2, 0, 2]) lattice(x, 4.24, 1.48, 1.27, x ? 0xb99c74 : 0xffbc58)
  for (const x of [-2, 2]) lattice(x, 1.73, 1.18, 1, 0xdfad65)
  const door = use('timber')
  door.box(ink, 0, 1.66, 1.54, 1.94, 1.85, 0.1)
  for (const x of [-0.42, 0.42]) {
    door.box(wood, x, 1.61, 1.63, 0.81, 1.78, 0.11)
    door.box(beam, x, 1.12, 1.7, 0.63, 0.54, 0.06)
    lattice(x, 1.93, 0.76, 0.89, 0xffb343)
  }
}
