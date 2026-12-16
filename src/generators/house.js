import { roofs } from './roof.js'
import { foundation, walls } from './walls.js'
import { openings } from './openings.js'
import { ink, beam, wood, stone } from './palette.js'
const { PI, sin, cos } = Math
export function house(use, params) {
  const parts = { foundation, walls, roof: roofs, openings, frame, lantern: lanterns }
  if (params.part === 'window') return openings(use, params)
  if (params.part) return parts[params.part](use, params)
  for (const build of Object.values(parts)) build(use, params)
}

function frame(use) {
  const { box, stroke } = use('timber')
  box(beam, 0, 3.3, 1.53, 6, 0.34, 0.11)
  box(beam, 0, 5.11, 1.52, 6, 0.4, 0.13)
  box(ink, 0, 2.67, 2.24, 6.4, 0.21, 0.22)
  for (const x of [-2.86, -1.13, 1.13, 2.86]) {
    box(beam, x, 3, 1.59, 0.14, 4.53, 0.16)
    stroke(beam, [x, 0.74, 2.24], [x, 2.66, 2.24], 0.091, 0.081, 8)
    use('stone').box(stone, x, 0.86, 2.24, 0.27, 0.3, 0.27)
    box(wood, x, 2.49, 2.24, 0.34, 0.11, 0.34)
    for (const side of [-1, 1]) stroke(beam, [x, 2.21, 2.24], [x + 0.39 * side, 2.63, 2.24], 0.044)
  }
  box(beam, 0, 3.5, 1.87, 6.28, 0.13, 0.95)
  for (let i = -18; i <= 18; i++)
    box(beam, i * 0.166, 3.82, 2.27, i % 6 ? 0.04 : 0.11, i % 6 ? 0.54 : 0.78, 0.08)
  for (const y of [3.64, 4.08]) box(wood, 0, y, 2.27, 6.19, 0.075, 0.12)
}
function lanterns(use, { part }) {
  const { box, stroke } = use('timber')
  for (const x of part ? [1.54] : [-1.54, 1.54]) {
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
}
