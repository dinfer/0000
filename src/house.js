// World units in metres. +Z faces the street. Batch all opaque parts together.
import { Geometry, Vec3 } from 'ogl'

const { sin, cos, PI, abs } = Math
const ink = 0x242a29,
  beam = 0x48372c,
  wood = 0x805235,
  plaster = 0xeee6d2
const stone = 0x85867b,
  slate = 0x444e50

export function house(gl, { lift, pitch, tiles }) {
  const positions = [],
    colors = [],
    normals = []
  function face(color, a, b, c, d) {
    const n = new Vec3().cross(new Vec3().sub(b, a), new Vec3().sub(c, a)).normalize()
    for (const v of d ? [a, b, c, a, c, d] : [a, b, c]) {
      positions.push(...v)
      normals.push(...n)
      colors.push(color >> 16, (color >> 8) & 255, color & 255)
    }
  }

  function box(color, x, y, z, w, h, d) {
    const v = Array.from({ length: 8 }, (_, i) => [
      x + (i & 1 ? w : -w) / 2,
      y + (i & 2 ? h : -h) / 2,
      z + (i & 4 ? d : -d) / 2,
    ])
    for (const ids of [
      [4, 5, 7, 6],
      [1, 0, 2, 3],
      [5, 1, 3, 7],
      [0, 4, 6, 2],
      [6, 7, 3, 2],
      [0, 1, 5, 4],
    ])
      face(color, ...ids.map((i) => v[i]))
  }

  // Tapered strokes for branches, turned wood, ridge caps and tile rolls.
  function stroke(color, a, b, r, s = r, sides = 5) {
    const dir = new Vec3().sub(b, a).normalize()
    const u = new Vec3().cross(dir, abs(dir.y) > 0.9 ? [1, 0, 0] : [0, 1, 0]).normalize()
    const v = new Vec3().cross(dir, u)
    function point(p, size, i) {
      const t = (2 * PI * i) / sides
      return p.map((x, j) => x + size * (cos(t) * u[j] + sin(t) * v[j]))
    }
    let p = point(a, r, 0),
      q = point(b, s, 0)
    for (let i = 1; i <= sides; i++) {
      const next = point(a, r, i),
        end = point(b, s, i)
      face(color, p, next, end, q)
      p = next
      q = end
    }
  }

  function roof(y, width, z0, z1, rise, main) {
    const at = (u, t) => [
      u * (width - 0.18 * (1 - t)),
      y + rise * (1 - t) * (1 - 0.53 * t) + lift * (0.18 + 0.82 * t * t) * u ** 6,
      z0 + (z1 - z0) * t,
    ]
    const rows = main ? 12 : 7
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
        face((i + j) % 5 === 1 ? 0x525b59 : slate, a, b, c, d)
        if ((i + j) % 3 !== 0)
          face(
            ink,
            d,
            c,
            at(v, k - 0.018).map((x, i) => (i === 1 ? x + 0.009 : x)),
            at(u, k - 0.018).map((x, i) => (i === 1 ? x + 0.009 : x)),
          )
        stroke(i % 4 === 0 ? 0x909997 : 0x697679, a, d, 0.043, 0.049, 4)
      }
      const a = at(u, 1),
        b = at(v, 1)
      const down = ([x, y, z]) => [x, y - 0.13, z]
      face(ink, a, b, down(b), down(a))
      stroke(ink, a, b, 0.052)
      stroke(beam, down(a), at(u, 0.72), 0.047)
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < rows; j++) stroke(ink, at(side, j / rows), at(side, (j + 1) / rows), 0.085)
      const [x, h, z] = at(side, 1)
      stroke(ink, [x, h, z], [x + side * 0.16, h + 0.24, z], 0.08, 0.006)
    }
    if (main && z1 > 0) {
      for (let i = -12; i < 12; i++) stroke(ink, at(i / 12, 0), at((i + 1) / 12, 0), 0.115)
      for (const side of [-1, 1]) {
        const [x, h, z] = at(side, 0)
        stroke(ink, [x, h, z], [x + side * 0.19, h + 0.32, z], 0.14, 0.025)
        stroke(ink, [x - 0.13 * side, h, z], [x - 0.21 * side, h + 0.22, z], 0.08, 0.012)
      }
    }
  }

  // Stone plinth and stairway
  for (let j = 0; j < 3; j++)
    for (let i = -4; i <= 4; i++)
      box((i + j) % 3 ? stone : 0x626d69, i * 0.76, 0.11 + j * 0.22, 0, 0.753, 0.215, 4.9)
  for (let j = 0; j < 4; j++) box(0xb2ab99, 0, 0.08 + j * 0.08, 3.54 - 0.32 * j, 2.46, 0.16 * (j + 1), 0.325)
  for (let j = 0; j < 4; j++) {
    box(0xe1d1b4, 0, 0.16 * (j + 1), 3.54 - 0.32 * j, 2.52, 0.043, 0.35)
    box(ink, 0, 0.16 * (j + 1) - 0.04, 3.71 - 0.32 * j, 2.46, 0.037, 0.02)
  }
  box(0x555950, 0, 0.68, 0, 6.96, 0.12, 5)
  box(plaster, 0, 3.01, -0.25, 6, 4.57, 3.5)
  for (const side of [-1, 1]) {
    roof(5.28, 3.6, -0.25, -0.25 + side * 2.43, pitch, true)
    const x = 3 * side
    for (let j = 0; j < 12; j++) {
      const point = (t) => [
        x,
        5.3 + pitch * (1 - t) * (1 - 0.53 * t) + lift * (0.18 + 0.82 * t * t) * 0.32,
        -0.25 + 2.43 * t,
      ]
      const a = point(j / 12),
        b = point((j + 1) / 12)
      for (const v of [1, -1]) {
        const at = ([x, y, z]) => [x, y, -0.25 + v * (z + 0.25)]
        // Mirroring a half-gable reverses its winding. Keep both halves facing out.
        const quad = [at(a), at(b), at([x, 5.1, b[2]]), at([x, 5.1, a[2]])]
        face(plaster, ...(side === v ? quad : quad.reverse()))
        stroke(ink, at(a), at(b), 0.055)
      }
    }
    for (const z of [-2, 1.5]) box(beam, x, 3, z, 0.13, 4.6, 0.13)
    box(stone, x, 1, -0.25, 0.06, 0.55, 3.54)
    for (const z of [-1.16, 0.64]) {
      box(beam, x, 3.98, z, 0.12, 1.03, 0.6)
      box(0xb89566, x + side * 0.07, 3.98, z, 0.04, 0.87, 0.46)
      for (let k = -1; k <= 1; k++) box(ink, x + side * 0.1, 3.98, z + k * 0.115, 0.04, 0.9, 0.035)
      box(ink, x, 3.44, z, 0.43, 0.085, 0.78)
    }
  }
  roof(2.78, 3.51, 1.36, 2.76, 0.76, false)
  box(beam, 0, 3.3, 1.53, 6, 0.34, 0.11)
  box(beam, 0, 5.11, 1.52, 6, 0.4, 0.13)
  box(ink, 0, 2.67, 2.24, 6.4, 0.21, 0.22)
  for (const x of [-2.86, -1.13, 1.13, 2.86]) {
    box(beam, x, 3, 1.59, 0.14, 4.53, 0.16)
    stroke(beam, [x, 0.74, 2.24], [x, 2.66, 2.24], 0.091, 0.081, 8)
    box(stone, x, 0.86, 2.24, 0.27, 0.3, 0.27)
    box(wood, x, 2.49, 2.24, 0.34, 0.11, 0.34)
    for (const side of [-1, 1]) stroke(beam, [x, 2.21, 2.24], [x + 0.39 * side, 2.63, 2.24], 0.044)
  }

  function lattice(x, y, w, h, light) {
    box(beam, x, y, 1.55, w, h, 0.15)
    box(light, x, y, 1.64, w - 0.13, h - 0.15, 0.03)
    for (let i = -4; i <= 4; i++)
      box(i % 3 ? beam : wood, x + (i * w) / 10, y, 1.674, i % 3 ? 0.03 : 0.06, h, 0.055)
    for (const t of [-0.38, -0.26, 0.26, 0.38]) box(beam, x, y + h * t, 1.68, w, 0.042, 0.055)
    box(ink, x, y - h / 2, 1.66, w + 0.13, 0.085, 0.26)
  }
  for (const x of [-2, 0, 2]) lattice(x, 4.24, 1.48, 1.27, x ? 0xb99c74 : 0xffbc58)
  for (const x of [-2, 2]) lattice(x, 1.73, 1.18, 1, 0xdfad65)
  box(ink, 0, 1.66, 1.54, 1.94, 1.85, 0.1)
  for (const x of [-0.42, 0.42]) {
    box(wood, x, 1.61, 1.63, 0.81, 1.78, 0.11)
    box(beam, x, 1.12, 1.7, 0.63, 0.54, 0.06)
    lattice(x, 1.93, 0.76, 0.89, 0xffb343)
  }
  box(beam, 0, 3.5, 1.87, 6.28, 0.13, 0.95)
  for (let i = -18; i <= 18; i++)
    box(beam, i * 0.166, 3.82, 2.27, i % 6 ? 0.04 : 0.11, i % 6 ? 0.54 : 0.78, 0.08)
  for (const y of [3.64, 4.08]) box(wood, 0, y, 2.27, 6.19, 0.075, 0.12)

  for (const x of [-1.54, 1.54]) {
    const ring = (y) => [x, y, 2.5]
    stroke(ink, ring(2.76), ring(2.41), 0.018)
    for (let i = 0; i < 8; i++) {
      const a = (PI * i) / 8,
        b = (PI * (i + 1)) / 8
      stroke(
        i % 2 ? 0xed5422 : 0xff842e,
        ring(2.18 + 0.27 * cos(a)),
        ring(2.18 + 0.27 * cos(b)),
        0.193 * sin(a),
        0.193 * sin(b),
        12,
      )
    }
    for (const y of [1.91, 2.45]) box(ink, x, y, 2.5, 0.19, 0.055, 0.19)
    stroke(0xba3519, ring(1.9), ring(1.68), 0.016, 0.048)
  }

  // Fixed calligraphic silhouette, with tapered side twigs.
  function limb(a, angle, len, r, level) {
    const b = [
      a[0] + len * sin(angle),
      a[1] + len * cos(angle),
      a[2] + len * 0.36 * sin(level * 3.7 + angle * 5),
    ]
    stroke(0x423931, a, b, r, r * 0.63)
    if (level > 0) {
      limb(b, angle + 0.33 * sin(level * 2.8 + angle), len * 0.83, r * 0.7, level - 1)
      limb(b, angle + (level % 2 ? -0.76 : 0.72), len * 0.66, r * 0.52, level - 1)
    }
  }
  const base = [-3.72, 0, 2.25],
    fork = [-3.46, 1.43, 2.19]
  // Low clusters of brush grass along the edges of the stone foundation.
  for (const [x, z, h] of [
    [-3.4, 2.65, 0.54],
    [-3, 2.63, 0.36],
    [2.65, 2.64, 0.42],
    [3.14, 2.61, 0.61],
    [3.59, 1.82, 0.44],
    [3.56, -1.64, 0.55],
    [-1.54, 2.74, 0.27],
  ]) {
    for (let j = -12; j <= 12; j++) {
      const dx = (j * h) / 16,
        y = h * (0.75 + 0.28 * cos(j * 14)) * (1 - abs(j) * 0.034)
      const foot = [x + dx * 0.46, 0, z + 0.13 * sin(j)],
        tip = [x + dx, y, z + 0.21 * sin(j)]
      const joint = [x + dx * 0.62, y * 0.72, z + 0.17 * sin(j)]
      const color = j % 3 ? 0x465448 : 0x798054
      stroke(color, foot, joint, 0.019, 0.037, 3)
      stroke(color, joint, tip, 0.037, 0.001, 3)
    }
  }
  stroke(beam, base, fork, 0.19, 0.125)
  limb(fork, -0.42, 1.16, 0.128, 7)
  limb(fork, 0.24, 0.81, 0.08, 6)
  limb([-3.93, 2.49, 2.04], -1.25, 0.67, 0.068, 5)

  return new Geometry(gl, {
    position: { size: 3, data: new Float32Array(positions) },
    normal: { size: 3, data: new Float32Array(normals) },
    pigment: { size: 3, type: gl.UNSIGNED_BYTE, data: new Uint8Array(colors), normalized: true },
  })
}
