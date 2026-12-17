import { Transform, Mat3, Vec3 } from 'ogl'

export function applyTRS(target, { position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1] }) {
  target.position.set(...position)
  target.rotation.order = 'XYZ'
  target.rotation.set(...rotation)
  target.scale.set(...scale)
  target.updateMatrix()
  return target.matrix
}

// Bake static instances together. Prototypes remain local and immutable.
export function batch(parts) {
  const length = parts.reduce((sum, p) => sum + p.geometry.position.length, 0)
  const position = new Float32Array(length),
    normal = new Float32Array(length),
    pigment = new Uint8Array((length / 3) * 4)
  // Only scene batches have paint coordinates. Model assembly precedes projection.
  const paintCoord = parts[0]?.geometry.paintCoord ? new Float32Array(pigment.length) : undefined
  let offset = 0
  const transform = new Transform(),
    v = new Vec3(),
    normals = new Mat3()
  for (const { geometry, instance } of parts) {
    const p = geometry.position,
      n = geometry.normal
    paintCoord?.set(geometry.paintCoord, (offset / 3) * 4)
    pigment.set(geometry.pigment, (offset / 3) * 4)
    if (
      !instance.matrix &&
      !instance.position?.some(Boolean) &&
      !instance.rotation?.some(Boolean) &&
      !instance.scale?.some((x) => x !== 1)
    ) {
      position.set(p, offset)
      normal.set(n, offset)
    } else {
      const matrix = instance.matrix ?? applyTRS(transform, instance)
      normals.getNormalMatrix(matrix)
      for (let i = 0; i < p.length; i += 3) {
        v.fromArray(p, i)
          .applyMatrix4(matrix)
          .toArray(position, offset + i)
        v.fromArray(n, i)
          .applyMatrix3(normals)
          .normalize()
          .toArray(normal, offset + i)
      }
    }
    offset += p.length
  }
  return { position, normal, pigment, paintCoord }
}
