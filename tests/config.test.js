import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Transform, Vec3 } from 'ogl'
import { game, gameSchema } from '../src/config/game.js'
import { primitives, registerPrimitive } from '../src/config/primitives.js'
import { shapeControls } from '../src/settings.js'
import { batch, applyTRS } from '../src/batch.js'

test('schema, sliders and generation share primitive definitions', () => {
  assert.throws(() => registerPrimitive(primitives.roof), /重复/)
  assert.deepEqual(
    shapeControls.find(([key]) => key === 'tiles'),
    ['tiles', '瓦垄', 20, 64, 2],
  )
  for (const p of Object.values(primitives)) {
    assert.deepEqual(p.schema.parse({}), p.defaults)
    assert.ok(!p.schema.safeParse({ unknown: 1 }).success)
  }
})
test('reject invalid references, duplicate ids, nested models, invalid primitive params and transforms', () => {
  for (const change of [
    (d) => (d.entryScene = 'missing'),
    (d) => (d.models.tuft = d.models.residence),
    (d) => (d.scenes.village.objects[0].model = 'missing'),
    (d) => (d.scenes.village.objects[1].id = 'house-1'),
    (d) => (d.scenes.village.objects[0].scale[0] = 0),
    (d) => (d.scenes.village.objects[1].params.depth = 50),
    (d) => (d.models.residence.children[0].model = 'residence'),
    (d) => (d.models.residence.children[0].id = 'roof'),
    (d) => (d.models.residence.children.find((c) => c.primitive === 'roof').params.tiles = 33),
  ]) {
    const doc = structuredClone(game)
    change(doc)
    assert.equal(gameSchema.safeParse(doc).success, false, String(change))
  }
})
test('static batch matches editable OGL transform with XYZ rotation and inverse transpose normals', () => {
  const instance = { position: [4, 2, 1], rotation: [0.4, 0.5, -0.7], scale: [2, 3, 0.5] }
  const geometry = { position: [1, 2, 3], normal: [1, 1, 0], pigment: [0, 0, 0, 1] }
  const result = batch([{ geometry, instance }])
  const mesh = new Transform()
  applyTRS(mesh, instance)
  mesh.updateMatrixWorld()
  assert.equal(mesh.rotation.order, 'XYZ')
  const expected = new Vec3(...geometry.position).applyMatrix4(mesh.worldMatrix)
  assert.ok(expected.distance(result.position) < 1e-5)
  const tangent = new Vec3(1, -1, 0).transformDirection(mesh.worldMatrix)
  const normal = new Vec3(...result.normal)
  assert.ok(Math.abs(normal.dot(tangent)) < 1e-5)
  assert.ok(Math.abs(normal.len() - 1) < 1e-5)
})
