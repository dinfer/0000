// Orthographic camera: zoom and transformed size determine detail, not distance.
// Nominal diameter in metres and two thresholds in logical screen pixels.
// Use fixed reference sizes so switching geometry never feeds back into selection.
const building = [7.52, 205, 145]
const profiles = {
  walker: [2.1, 66, 31],
  pine: [5.5, 212, 87],
  bareTree: [6.25, 275, 128],
  tuft: [0.75, 34, 15],
  window: [1.62, 88, 40],
  lantern: [1.08, 54, 25],
}

// Largest radius of a unit sphere after the world transform and projection
// onto the camera's right/up axes. Includes shear from nested groups.
export function projectedScale(matrix, yaw, tilt) {
  if (!matrix) return 1
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    u = Math.sin(tilt),
    v = Math.cos(tilt)
  let xx = 0,
    xy = 0,
    yy = 0
  for (let i = 0; i < 12; i += 4) {
    const a = matrix[i],
      b = matrix[i + 1],
      d = matrix[i + 2]
    const x = c * a - s * d,
      y = v * b - u * (s * a + c * d)
    xx += x * x
    xy += x * y
    yy += y * y
  }
  return Math.sqrt((xx + yy + Math.hypot(xx - yy, 2 * xy)) / 2)
}

export function chooseLevel(pixels, near, mid, previous) {
  const boundary = (limit, index) => limit * (previous == null ? 1 : previous <= index ? 0.93 : 1.07)
  return pixels >= boundary(near, 0) ? 0 : pixels >= boundary(mid, 1) ? 1 : 2
}

export function createLodSelector() {
  let history = new Map()
  return (instances, ppm, { yaw, tilt, lod = -1 }) => {
    const next = new Map()
    const levels = instances.map((item) => {
      const [size, near, mid] = profiles[item.asset] ?? building
      const factor = item.asset === 'tuft' ? (item.params?.height ?? 0.5) / 0.5 : 1
      const pixels = ppm * size * factor * projectedScale(item.matrix, yaw, tilt)
      const key = item.id + '/' + item.asset
      const level = chooseLevel(pixels, near, mid, history.get(key))
      next.set(key, level)
      return lod < 0 ? level : lod
    })
    history = next
    return levels
  }
}

export function boundsOf(position) {
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < position.length; i++) {
    const a = i % 3
    min[a] = Math.min(min[a], position[i])
    max[a] = Math.max(max[a], position[i])
  }
  return { center: min.map((v, i) => (v + max[i]) / 2), scale: min.map((v, i) => max[i] - v) }
}
