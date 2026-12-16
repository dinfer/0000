import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vec3, Transform } from 'ogl'
import { applyTRS } from '../src/batch.js'
import { axes, basis, dragHandle, hitHandle } from '../src/gizmoMath.js'

test('scale handles follow local axes and translation stays in world space', () => {
  const rotation = [0.2, 0.6, -0.45]
  const m = applyTRS(new Transform(), { rotation })
  for (let i = 0; i < 3; i++) {
    const expected = new Vec3(...axes[i]).transformDirection(m)
    assert.ok(basis('scale', rotation)[i][i].distance(expected) < 1e-6)
    assert.equal(basis('position', rotation)[i][i].distance(axes[i]), 0)
  }
})
test('projected axis drag ignores perpendicular movement, center moves on ground', () => {
  const projection = {
    center: [100, 100],
    vectors: [[[40, 0]], [[0, -80]], [[-36, 14]]],
    ppm: 20,
    mode: 'position',
  }
  const item = { position: [20, 1, 1] }
  const hit = hitHandle(projection, [137, 101])
  assert.deepEqual(dragHandle(item, hit, [10, -25]).position, [21, 1, 1])
  assert.deepEqual(dragHandle(item, hitHandle(projection, [100, 100]), [], [], [1, 2]).position, [21, 1, 3])
  assert.equal(hitHandle(projection, [180, 170]), undefined)
})
test('rotation crosses angle wrap continuously and edge-on rings remain finite', () => {
  const projection = {
    center: [0, 0],
    mode: 'rotation',
    vectors: [
      [
        [60, 0],
        [0, 30],
      ],
    ],
  }
  const hit = hitHandle(projection, [-60, 1])
  assert.ok(Math.abs(hit.delta([0, -2], [-60, -1]) - 2 * Math.atan(1 / 30)) < 1e-6)
  projection.vectors = [
    [
      [60, 0],
      [0, 0],
    ],
  ]
  const edge = hitHandle(projection, [20, 0])
  assert.ok(Number.isFinite(edge.delta([12, 5], [32, 5])))
})
test('uniform scale is proportional, positive and independent of former slider limits', () => {
  const obj = { scale: [1, 3, 5] }
  const hit = { mode: 'scale', index: -1 }
  const next = dragHandle(obj, hit, [0, -100])
  assert.ok(next.scale[2] > 5)
  assert.equal(next.scale[1], 3 * next.scale[0])
  assert.ok(dragHandle(obj, hit, [0, 500]).scale[0] > 0)
})
