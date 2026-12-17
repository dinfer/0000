import { beam } from './palette.js'
const { abs, cos, sin } = Math
export function tree(use, { depth }, lod) {
  const { stroke } = use('bark')
  // Fixed calligraphic silhouette, with tapered side twigs.
  function limb(a, angle, len, r, level) {
    const b = [
      a[0] + len * sin(angle),
      a[1] + len * cos(angle),
      a[2] + len * 0.36 * sin(level * 3.7 + angle * 5),
    ]
    const min = [0.009, 0.022, 0.043][lod]
    stroke(0x423931, a, b, Math.max(r, min), Math.max(r * 0.63, min * 0.8), [5, 4, 3][lod])
    if (level > 0) {
      limb(b, angle + 0.33 * sin(level * 2.8 + angle), len * 0.83, r * 0.7, level - 1)
      // Preserve the primary path to its tip. Prune only lateral offshoots,
      // never renumber levels (the branch angles depend on the original level).
      if (level > [0, 2, 4][lod]) limb(b, angle + (level % 2 ? -0.76 : 0.72), len * 0.66, r * 0.52, level - 1)
    }
  }
  const base = [0, 0, 0],
    fork = [0.26, 1.43, -0.06]
  stroke(beam, base, fork, 0.19, 0.125)
  limb(fork, -0.42, 1.16, 0.128, depth)
  limb(fork, 0.24, 0.81, 0.08, depth - 1)
  limb([-0.21, 2.49, -0.21], -1.25, 0.67, 0.068, depth - 2)
}
export function grass(use, { height: h }, lod) {
  const { stroke } = use('grass')
  for (let j = -12; j <= 12; j += [1, 2, 4][lod]) {
    const dx = (j * h) / 16,
      y = h * (0.75 + 0.28 * cos(j * 14)) * (1 - abs(j) * 0.034)
    const foot = [dx * 0.46, 0, 0.13 * sin(j)],
      tip = [dx, y, 0.21 * sin(j)]
    const joint = [dx * 0.62, y * 0.72, 0.17 * sin(j)]
    const color = j % 3 ? 0x465448 : 0x798054
    const radius = [0.037, 0.05, 0.072][lod]
    stroke(color, foot, joint, lod ? radius * 0.52 : 0.019, radius, 3)
    stroke(color, joint, tip, radius, lod ? 0.01 : 0.001, 3)
  }
}
