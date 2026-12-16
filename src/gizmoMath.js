import { Quat, Vec3 } from 'ogl'

export const axes = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]

// Translation uses world axes, scaling uses local axes. Each XYZ Euler angle
// rotates about the axis carried by just the rotations preceding it.
export function basis(mode, rotation = [0, 0, 0]) {
  return axes.map((_, i) => {
    const q = new Quat()
    const count = mode === 'rotation' ? i : mode === 'scale' ? 3 : 0
    for (let j = 0; j < count; j++) q['rotate' + 'XYZ'[j]](rotation[j])
    return axes.map((axis) => new Vec3(...axis).applyQuaternion(q))
  })
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1]
const cross = (a, b) => a[0] * b[1] - a[1] * b[0]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]]
const length = (a) => Math.hypot(...a)

// Orthographic projection is linear. Use the same projected vectors for
// touch tolerance (CSS pixels) and drag constraints, frozen at pointer down.
export function hitHandle({ mode, center, vectors, ppm }, point) {
  const p = sub(point, center)
  if (mode === 'place') {
    if (length(sub(p, [78, 0])) < 15) return { mode: 'scale', index: -1 }
    if (Math.abs(p[0]) < 13 && p[1] < -17 && p[1] >= vectors[1][0][1] - 12) {
      return { mode: 'position', index: 1, delta: (d) => (d[1] * 80) / (vectors[1][0][1] * ppm) }
    }
    if (Math.abs(length(p) - 51) < 12) {
      let previous = Math.atan2(-p[1], p[0]),
        total = 0
      return {
        mode: 'rotation',
        index: 1,
        delta: (_, current) => {
          const [x, y] = sub(current, center)
          const next = Math.atan2(-y, x)
          total += Math.atan2(Math.sin(next - previous), Math.cos(next - previous))
          previous = next
          return total
        },
      }
    }
    return length(p) < 18 ? { mode: 'position', index: -1 } : undefined
  }
  if (mode !== 'rotation' && length(p) < 15) return { mode, index: -1 }
  let best = mode === 'rotation' ? 12 : 16,
    hit
  vectors.forEach(([u, v], index) => {
    if (mode !== 'rotation') {
      const len = length(u)
      if (len < 19) return
      const t = Math.min(1, Math.max(0, dot(p, u) / (len * len)))
      const distance = length(
        sub(
          p,
          u.map((x) => t * x),
        ),
      )
      if (distance < best) {
        best = distance
        hit = { mode, index, delta: (d) => (dot(d, u) / (len * len)) * (mode === 'position' ? 80 / ppm : 1) }
      }
      return
    }
    // Project the torus centerline to an ellipse, including nearly edge-on rings.
    for (let j = 0; j < 96; j++) {
      const a = (j * Math.PI) / 48,
        c = Math.cos(a),
        s = Math.sin(a)
      const distance = length(sub(p, [c * u[0] + s * v[0], c * u[1] + s * v[1]]))
      if (distance >= best) continue
      best = distance
      const tangent = [c * v[0] - s * u[0], c * v[1] - s * u[1]]
      const det = cross(u, v)
      const angle = (w) => Math.atan2(cross(u, w) / det, cross(w, v) / det)
      let previous = Math.abs(det) < 600 ? 0 : angle(p),
        total = 0
      hit = {
        mode,
        index,
        delta: (d, current) => {
          if (Math.abs(det) < 600) return dot(d, tangent) / Math.max(650, dot(tangent, tangent))
          const next = angle(sub(current, center))
          total += Math.atan2(Math.sin(next - previous), Math.cos(next - previous))
          previous = next
          return total
        },
      }
    }
  })
  return hit
}

export function dragHandle(item, hit, delta, current, ground) {
  const { mode, index } = hit
  if (mode === 'position' && index === -1) {
    const [x, y, z] = item.position
    return { ...item, position: [x + ground[0], y, z + ground[1]] }
  }
  const values = item[mode] ?? Array(3).fill(mode === 'scale' ? 1 : 0)
  const amount = index === -1 ? -delta[1] / 100 : hit.delta(delta, current)
  const next = values.map((v, i) => {
    if (index !== -1 && index !== i) return v
    return mode === 'scale' ? v * Math.exp(amount) : v + amount
  })
  if (next.some((v) => !Number.isFinite(v) || (mode === 'scale' && v <= 0))) return item
  return { ...item, [mode]: next }
}
