import test from 'node:test'
import assert from 'node:assert/strict'
import { Camera, Mat4 } from 'ogl'
import { street } from '../src/stress.js'
import { groupInstances, intersects, packMatrices } from '../src/instances.js'
import { createAssetCache } from '../src/assets.js'
import { createLodSelector } from '../src/lod.js'
import { frameStats } from '../src/stats.js'

test('49 homes share three far prototypes, with stable culling on the portrait camera', () => {
  const instances = street(7).filter((o) => !o.group)
  const yaw = 0.52,
    tilt = 0.68,
    ppm = (390 / 12.8) * 0.72
  const levels = createLodSelector()(instances, ppm, { yaw, tilt })
  const parts = createAssetCache()(instances, {}, levels)
  assert.equal(parts.length, 245)
  const groups = groupInstances(parts, null)
  assert.equal(groups.size, 3)
  const camera = new Camera(null)
  const x = 195 / ppm,
    y = 235 / ppm
  camera.orthographic({ left: -x, right: x, bottom: -y, top: y })
  const r = 45 * Math.cos(tilt)
  camera.position.set(r * Math.sin(yaw), 1.5 + 45 * Math.sin(tilt), r * Math.cos(yaw))
  camera.lookAt([0, 1.5, 0])
  camera.updateMatrixWorld()
  camera.updateFrustum()
  const visible = groupInstances(parts, camera.frustum)
  let count = 0,
    faces = 0
  for (const [data, group] of visible) {
    assert.equal(group.capacity, groups.get(data).capacity)
    count += group.matrices.length
    faces += (group.matrices.length * data.position.length) / 9
  }
  assert.equal(count, 130)
  assert.equal(faces, 92948)
})

test('support test includes touching and sheared boxes, excludes fully outside boxes', () => {
  const plane = Object.assign([1, 0, 0], { constant: 0 })
  const bounds = { center: [0, 0, 0], scale: [2, 2, 2] }
  const matrix = new Mat4()
  matrix[12] = -2
  assert.equal(intersects([plane], matrix, bounds), false)
  matrix[4] = -1
  assert.equal(intersects([plane], matrix, bounds), true)
  matrix[4] = 2
  assert.equal(intersects([plane], matrix, bounds), true)
})

test('unchanged float32 matrices do not trigger uploads', () => {
  const a = new Mat4(),
    b = new Mat4()
  b[12] = 0.32
  const data = new Float32Array(32)
  assert.ok(packMatrices(data, [a, b]))
  assert.equal(packMatrices(data, [a, b]), false)
  assert.ok(packMatrices(data, [b]))
  assert.equal(data[12], Math.fround(0.32))
})

test('changing submission counts does not restart FPS measurement', () => {
  let result
  const stats = frameStats((r) => (result = r))
  const mesh = {
    onAfterRender(cb) {
      this.draw = cb
    },
    gl: { TRIANGLES: 4 },
    mode: 4,
    geometry: { drawRange: { count: 6 }, isInstanced: true },
  }
  stats.track(mesh)
  for (let i = 0; i <= 30; i++) {
    stats.begin()
    mesh.geometry.instancedCount = i + 1
    mesh.draw({ mesh })
    stats.end((i * 1000) / 60, true, { counts: [0, 0, 31], faces: 62, bytes: 100, submitted: i + 1 })
  }
  assert.equal(result.triangles, 62)
  assert.equal(result.draws, 1)
  assert.ok(Math.abs(result.fps - 60) < 1e-6)
})
