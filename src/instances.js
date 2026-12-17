import { boundsOf } from './lod.js'

// Project each local box onto the six plane normals. Works for sheared groups too.
export function intersects(planes, m, { center, scale }) {
  for (const n of planes) {
    const dot = (i) => n[0] * m[i] + n[1] * m[i + 1] + n[2] * m[i + 2]
    let support = dot(12) + n.constant
    for (let i = 0; i < 3; i++) {
      const axis = dot(i * 4)
      support += center[i] * axis + Math.abs(axis) * scale[i] * 0.5
    }
    if (support < -1e-5) return false
  }
  return true
}

const bounds = new WeakMap()
export function groupInstances(parts, planes) {
  const groups = new Map()
  for (const { geometry, instance } of parts) {
    let group = groups.get(geometry)
    if (!group) {
      group = { capacity: 0, matrices: [] }
      groups.set(geometry, group)
    }
    group.capacity++
    if (planes) {
      if (!bounds.has(geometry)) bounds.set(geometry, boundsOf(geometry.position))
      if (!intersects(planes, instance.matrix, bounds.get(geometry))) continue
    }
    group.matrices.push(instance.matrix)
  }
  return groups
}

// Retain the previous upload when moving the camera within the same visible set.
export function packMatrices(data, matrices) {
  let changed = false
  let i = 0
  for (const matrix of matrices) {
    for (const value of matrix) {
      const f = Math.fround(value)
      if (data[i] !== f) {
        data[i] = f
        changed = true
      }
      i++
    }
  }
  return changed
}
