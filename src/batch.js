// Bake static instances together. Prototypes remain local and immutable.
export function batch(parts) {
  const length = parts.reduce((sum, p) => sum + p.geometry.position.length, 0)
  const position = new Float32Array(length),
    normal = new Float32Array(length),
    pigment = new Uint8Array((length / 3) * 4)
  let offset = 0
  for (const { geometry, instance } of parts) {
    const {
      position: [x, y, z],
      scale: [sx, sy, sz] = [1, 1, 1],
      yaw = 0,
    } = instance
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const p = geometry.position,
      n = geometry.normal
    pigment.set(geometry.pigment, (offset / 3) * 4)
    if (!yaw && !x && !y && !z && sx === 1 && sy === 1 && sz === 1) {
      position.set(p, offset)
      normal.set(n, offset)
    } else {
      for (let i = 0; i < p.length; i += 3) {
        const j = offset + i
        position[j] = x + c * sx * p[i] + s * sz * p[i + 2]
        position[j + 1] = y + sy * p[i + 1]
        position[j + 2] = z - s * sx * p[i] + c * sz * p[i + 2]
        // Inverse transpose for nonuniform scale.
        const a = n[i] / sx,
          b = n[i + 1] / sy,
          d = n[i + 2] / sz
        const len = Math.hypot(a, b, d) || 1
        normal[j] = (c * a + s * d) / len
        normal[j + 1] = b / len
        normal[j + 2] = (c * d - s * a) / len
      }
    }
    offset += p.length
  }
  return { position, normal, pigment }
}
