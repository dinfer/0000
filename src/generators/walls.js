import { plaster, ink, stone, beam } from './palette.js'
export function foundation(use, params, lod) {
  const { box } = use('stone')
  // Stone plinth and stairway
  if (lod === 2) box(stone, 0, 0.33, 0, 6.84, 0.66, 4.9)
  else if (lod === 1) for (let j = 0; j < 3; j++) box(stone, 0, 0.11 + j * 0.22, 0, 6.84, 0.215, 4.9)
  else
    for (let j = 0; j < 3; j++)
      for (let i = -4; i <= 4; i++)
        box((i + j) % 3 ? stone : 0x626d69, i * 0.76, 0.11 + j * 0.22, 0, 0.753, 0.215, 4.9)
  for (let j = 0; j < 4; j++) box(0xb2ab99, 0, 0.08 + j * 0.08, 3.54 - 0.32 * j, 2.46, 0.16 * (j + 1), 0.325)
  for (let j = 0; j < 4; j++) {
    box(0xe1d1b4, 0, 0.16 * (j + 1), 3.54 - 0.32 * j, 2.52, 0.043, 0.35)
    if (lod < 2) box(ink, 0, 0.16 * (j + 1) - 0.04, 3.71 - 0.32 * j, 2.46, 0.037, 0.02)
  }
  box(0x555950, 0, 0.68, 0, 6.96, 0.12, 5)
}
export function walls(use, { pitch, lift }, lod) {
  const { face } = use('plaster')
  const { stroke } = use('tile')
  // Continue each gable strip to the foundation to avoid a T-junction at the eave.
  const eave = 5.295,
    base = 0.725
  for (const side of [-1, 1]) {
    const z = -0.25 + side * 1.75
    const x = 3 * side
    face(plaster, [-x, base, z], [x, base, z], [x, eave, z], [-x, eave, z])
    // Align the ninth subdivision with the front/back wall under the overhang.
    const tAt = (j) => (j === 9 ? 1.75 / 2.43 : j / 12)
    for (let j = 0; j < 12; j++) {
      const point = (t) => [
        x,
        5.3 + pitch * (1 - t) * (1 - 0.53 * t) + lift * (0.18 + 0.82 * t * t) * 0.32,
        -0.25 + 2.43 * t,
      ]
      const a = point(tAt(j)),
        b = point(tAt(j + 1))
      for (const v of [1, -1]) {
        const at = ([x, y, z]) => [x, y, -0.25 + v * (z + 0.25)]
        // Mirroring a half-gable reverses its winding. Keep both halves facing out.
        const bottom = j < 9 ? base : eave
        const quad = [at(a), at(b), at([x, bottom, b[2]]), at([x, bottom, a[2]])]
        face(plaster, ...(side === v ? quad : quad.reverse()))
        stroke(ink, at(a), at(b), 0.055, 0.055, [5, 4, 3][lod])
      }
    }
    for (const z of [-2, 1.5]) use('timber').box(beam, x, 3, z, 0.13, 4.6, 0.13)
    use('stone').box(stone, x, 1, -0.25, 0.06, 0.55, 3.54)
  }
}
