import { slate, ink, beam } from './palette.js'
export function roofs(use, { lift, pitch, tiles }, lod) {
  // Keep the ridge and both corners on the same analytic curve at every level.
  if (lod) tiles = lod === 1 ? Math.round(tiles / 4) * 2 : 12
  const { face, stroke } = use('tile')
  function roof(y, width, z0, z1, rise, main) {
    const at = (u, t) => [
      u * (width - 0.18 * (1 - t)),
      y + rise * (1 - t) * (1 - 0.53 * t) + lift * (0.18 + 0.82 * t * t) * u ** 6,
      z0 + (z1 - z0) * t,
    ]
    const rows = (main ? [12, 6, 4] : [7, 4, 3])[lod]
    // Fixed irregular pigment variations, independent of camera and generation order.
    const tone = (i, j) => Math.sin(37 * i + 71 * j + 13 * i * j + z1)
    for (let i = 0; i < tiles; i++) {
      const u = (2 * i) / tiles - 1,
        v = (2 * (i + 1)) / tiles - 1
      for (let j = 0; j < rows; j++) {
        const t = j / rows,
          k = (j + 1) / rows
        const a = at(u, t),
          b = at(v, t),
          c = at(v, k),
          d = at(u, k)
        face(tone(i, j) > 0.8 ? 0x525b59 : slate, a, b, c, d)
        if (!lod && (i + j + Math.floor(2 * tone(i, -1))) % 3 !== 0)
          face(
            ink,
            d,
            c,
            at(v, k - 0.018).map((x, i) => (i === 1 ? x + 0.009 : x)),
            at(u, k - 0.018).map((x, i) => (i === 1 ? x + 0.009 : x)),
          )
        if (lod === 1) {
          const raised = (point) => point.map((p, i) => (i === 1 ? p + 0.018 : p))
          const edge = (t) => raised(at(u + 0.024, t))
          face(0x66716f, raised(a), edge(t), edge(k), raised(d))
        }
        if (!lod) stroke(tone(i, -2) > 0.7 ? 0x909997 : 0x697679, a, d, 0.043, 0.049, 4)
      }
      const a = at(u, 1),
        b = at(v, 1)
      const down = ([x, y, z]) => [x, y - 0.13, z]
      face(ink, a, b, down(b), down(a))
      if (!lod) stroke(ink, a, b, 0.052)
      if (!lod) stroke(beam, down(a), down(at(u, 0.72)), 0.047)
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < rows; j++) stroke(ink, at(side, j / rows), at(side, (j + 1) / rows), 0.085)
      const [x, h, z] = at(side, 1)
      stroke(ink, [x, h, z], [x + side * 0.16, h + 0.24, z], 0.08, 0.006)
    }
    if (main && z1 > 0) {
      const count = [12, 8, 5][lod]
      for (let i = -count; i < count; i++)
        stroke(ink, at(i / count, 0), at((i + 1) / count, 0), 0.115, 0.115, lod ? 4 : 5)
      for (const side of [-1, 1]) {
        const [x, h, z] = at(side, 0)
        stroke(ink, [x, h, z], [x + side * 0.19, h + 0.32, z], 0.14, 0.025)
        stroke(ink, [x - 0.13 * side, h, z], [x - 0.21 * side, h + 0.22, z], 0.08, 0.012)
      }
    }
  }
  for (const side of [-1, 1]) roof(5.28, 3.6, -0.25, -0.25 + side * 2.43, pitch, true)
  roof(2.78, 3.51, 1.36, 2.76, 0.76, false)
}
