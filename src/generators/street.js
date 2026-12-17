import { beam, wood, ink, stone, slate, plaster } from './palette.js'
const { PI, sin, cos } = Math

// A low, open-front shop. Its tiled roof is shared with the courtyard wall.
function canopy(use, lod, y, w, d, rise) {
  const { face, stroke } = use('tile')
  const n = [30, 18, 10][lod]
  for (const side of [-1, 1]) {
    const point = (u, t) => [
      u * (w - 0.15 + 0.15 * t),
      y + rise * (1 - t) * (1 - 0.43 * t) + (0.08 + 0.32 * t) * u ** 6,
      t * side * d,
    ]
    for (let i = -n / 2; i < n / 2; i++) {
      const a = (2 * i) / n,
        b = (2 * (i + 1)) / n
      for (let j = 0; j < 3; j++) {
        const p = point(a, j / 3),
          q = point(a, (j + 1) / 3)
        const quad = [p, q, point(b, (j + 1) / 3), point(b, j / 3)]
        face(i % 4 ? slate : 0x536060, ...(side === 1 ? quad : quad.reverse()))
        if (lod < 2) stroke(0x687174, p, q, 0.035, 0.04, lod ? 3 : 4)
      }
      stroke(ink, point(a, 1), point(b, 1), 0.075)
      if (side === 1) stroke(ink, point(a, 0), point(b, 0), 0.083)
    }
    const tip = point(side, 0)
    stroke(ink, tip, [tip[0] + 0.24 * side, tip[1] + 0.27, 0], 0.115, 0.015)
  }
}
export function shop(use, params, lod) {
  const { box, stroke } = use('timber')
  use('stone').box(stone, 0, 0.16, 0, 6, 0.32, 4.3)
  use('stone').box(0xb7b5a5, 0, 0.08, 2.35, 3, 0.16, 0.42)
  use('plaster').box(plaster, 0, 1.67, -0.32, 5.8, 2.7, 3)
  box(beam, 0, 1.65, 1.23, 5.78, 2.68, 0.14)
  box(ink, 0, 2.86, 1.82, 6.26, 0.32, 0.26)
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.1
    box(i === 0 ? 0xffb753 : i === -1 ? 0xba6734 : 0x94613b, x, 1.87, 1.32, 0.96, 1.36, 0.04)
    for (let j = -3; j <= 3; j += lod === 2 ? 3 : lod ? 2 : 1)
      box(beam, x + j * 0.13, 1.86, 1.38, 0.04, 1.45, 0.055)
    for (const h of [1.38, 2.23, 2.4]) box(beam, x, h, 1.39, 1, 0.055, 0.055)
    box(wood, x, 0.8, 1.32, 0.96, 0.72, 0.075)
  }
  for (const x of [-2.8, -1.1, 1.1, 2.8]) {
    stroke(beam, [x, 0.3, 1.85], [x, 2.88, 1.85], 0.095)
    use('stone').box(stone, x, 0.43, 1.85, 0.3, 0.3, 0.3)
  }
  // Split indigo door curtain and a projecting wooden sign.
  for (let i = -2; i <= 2; i++) box(0x335058, i * 0.4, 2.35, 1.9, 0.38, 0.76 - 0.045 * cos(i * 3), 0.04)
  box(beam, 2.75, 2.68, 2.6, 0.1, 0.12, 1.8)
  box(0x973822, 2.75, 1.89, 3.22, 0.1, 1.46, 0.56)
  for (const h of [1.38, 2.41]) box(0xe2b267, 2.75, h, 3.22, 0.11, 0.045, 0.56)
  canopy(use, lod, 2.99, 3.42, 2.5, 1.24)
}
export function wall(use, params, lod) {
  use('stone').box(stone, 0, 0.24, 0, 6, 0.48, 0.48)
  use('plaster').box(plaster, 0, 1.38, 0, 6, 1.8, 0.4)
  canopy(use, lod, 2.27, 3.12, 0.43, 0.26)
}
export function walker(use, { canopyColor }, lod) {
  const { stroke, face } = use('timber')
  const colors = [
    [0x384041, 0x263335],
    [0xfa612f, 0xe74523],
    [0xe1d7bf, 0xfff3d3],
  ][canopyColor]
  const robe = canopyColor === 2 ? 0x78704e : canopyColor ? 0x99382a : 0x43585b
  for (const s of [-1, 1]) {
    stroke(ink, [0.12 * s, 0.03, 0.13 * s], [0.09 * s, 0.63, 0], 0.046, 0.085)
    stroke(ink, [0.12 * s, 0.04, 0.13 * s], [0.12 * s, 0.04, 0.13 * s + 0.15], 0.06)
  }
  stroke(robe, [0, 0.36, 0], [0, 1.26, 0], 0.29, 0.2, 8)
  stroke(0x242629, [0, 1.24, 0], [0, 1.54, 0], 0.125, 0.145)
  stroke(0xb08967, [0, 1.25, 0.075], [0, 1.44, 0.075], 0.099, 0.122)
  stroke(0x242c2a, [-0.18, 1.28, 0], [0.12, 1.09, 0.18], 0.057, 0.041)
  stroke(0x353732, [-0.19, 1.23, 0], [-0.24, 0.8, 0.07], 0.12, 0.14)
  stroke(robe, [0.17, 1.19, 0], [0.3, 0.94, 0.22], 0.13, 0.095)
  stroke(ink, [0.3, 0.89, 0.22], [0.3, 2.09, 0.22], 0.024)
  const n = lod === 2 ? 10 : 18
  const at = (i, r) => [
    0.3 + cos((i * 2 * PI) / n) * r,
    2.03 - r * 0.4 + 0.09 * cos((i * 2 * PI) / n) * r,
    0.22 + sin((i * 2 * PI) / n) * r,
  ]
  for (let i = 0; i < n; i++) {
    const a = at(i, 0.86),
      b = at(i + 1, 0.86)
    face(colors[i % 2], at(i, 0), a, b)
    stroke(ink, a, b, 0.014, 0.014, 3)
    if (lod !== 2)
      stroke(canopyColor === 1 ? 0x9b351c : canopyColor === 2 ? 0x948674 : ink, at(i, 0), a, 0.012, 0.016, 3)
  }
}
export function pine(use, { spread }, lod) {
  const { stroke } = use('bark')
  const { face } = use('grass')
  const points = [
    [0, 0, 0],
    [-0.16, 1.6, 0],
    [0.35, 2.65, -0.1],
    [0.18, 3.58, 0],
    [0.67, 4.21, 0.13],
    [0.49, 4.83, 0],
  ]
  for (let i = 1; i < points.length; i++) {
    const root = points[i]
    stroke(0x34342d, points[i - 1], root, 0.2 - 0.028 * i, 0.16 - 0.027 * i)
    for (const side of [-1, 1]) {
      const length = (3 - i * 0.37) * spread * (side < 0 ? 0.79 : 1)
      const bend = [root[0] + side * length * 0.47, root[1] + 0.38, root[2] + sin(i * 4) * 0.56]
      stroke(ink, root, bend, 0.115 - 0.015 * i, 0.059)
      for (let k = 0; k < 3; k++) {
        const x = bend[0] + side * length * (0.55 - 0.21 * k),
          y = bend[1] + 0.16 + k * 0.16,
          z = bend[2] + 0.6 * (k - 1)
        stroke(ink, bend, [x, y, z], 0.063, 0.014)
        const count = [89, 51, 30][lod]
        for (let j = 0; j < count; j++) {
          const a = j * 2.4 + i,
            r = 0.83 * Math.sqrt(j / count)
          const X = x + r * cos(a),
            Z = z + r * sin(a),
            Y = y + 0.24 - r * 0.27 + 0.09 * sin(13 * j)
          const w = (lod === 2 ? 0.25 : 0.15) + 0.06 * cos(7 * j)
          const c = [0x47503b, 0x626942, 0x253c34, 0x697249, 0x384d3b][j % 5]
          face(c, [X - w, Y, Z], [X, Y + 0.13, Z - w], [X + w, Y + 0.08, Z], [X, Y - 0.09, Z + w])
        }
      }
    }
  }
}

// Bamboo fruit stand, two trays under a faded canvas awning.
export function stall(use, params, lod) {
  const { stroke, box, face } = use('timber')
  for (const x of [-1.08, 1.08]) {
    for (const s of [-1, 1]) stroke(beam, [x, 0, s * 0.42], [x, s === 1 ? 1.98 : 2.34, s * 0.42], 0.047)
    stroke(wood, [x, 2.42, -0.79], [x, 1.84, 0.85], 0.055)
  }
  box(wood, 0, 0.79, 0, 2.48, 0.15, 1.06)
  box(0x674830, 0, 0.32, 0.32, 2.07, 0.64, 0.08)
  for (let i = 0; i < 8; i++) {
    const x = i * 0.33 - 1.32
    const c = i % 2 ? 0xcbab78 : 0xe3c697
    face(c, [x, 2.49, -0.75], [x, 1.89, 0.85], [x + 0.33, 1.89, 0.85], [x + 0.33, 2.49, -0.75])
    box(c, x + 0.16, 1.79, 0.85, 0.323, 0.21, 0.016)
  }
  for (const x of [-0.64, 0.2, 0.89]) {
    stroke(0x9a642e, [x, 0.87, 0.06], [x, 0.99, 0.06], 0.31, 0.38, 8)
    if (lod < 2)
      for (let i = 0; i < 9; i++) {
        const r = i * 0.032,
          X = x + r * cos(2.4 * i),
          z = r * sin(2.4 * i),
          y = 1.14 - 0.017 * i
        stroke(x > 0 ? 0xe5791c : 0x839449, [X, y, z], [X, y + 0.15, z], 0.09, 0.08, 5)
      }
  }
}

export function swallows(use) {
  const { stroke } = use('bark')
  for (const [x, y, s, tilt] of [
    [0, 0, 0.86, -0.17],
    [0.95, 0.44, 1, 0.17],
    [1.82, 0.28, 0.62, -0.12],
  ]) {
    for (const side of [-1, 1]) {
      const a = [x, y, 0],
        b = [x + side * s * 0.21, y + s * (0.15 + tilt * side), -0.08]
      stroke(ink, a, b, 0.027 * s, 0.022 * s, 4)
      stroke(ink, b, [x + side * s * 0.49, b[1] + 0.042, 0.02], 0.022 * s, 0.003, 4)
    }
  }
}
