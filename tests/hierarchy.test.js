import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hierarchy, localEdit, reparent, copyGroup } from '../src/hierarchy.js'
import { editorScene, toGame } from '../src/sceneData.js'
import { batch } from '../src/batch.js'
import { gameSchema } from '../src/config/game.js'
import { hitHandle, dragHandle } from '../src/gizmoMath.js'

const group = { id: 'a', group: '庭院', rotation: [0, Math.PI / 2, 0], position: [2, 0, 1], scale: [2, 2, 2] }
const child = { id: 'b', group: '花坛', parent: 'a', position: [1, 0, 0] }
const grass = { id: 'c', asset: 'tuft', parent: 'b', position: [0, 0, 1] }
const items = [grass, child, group]
function close(actual, expected) {
  assert.equal(actual.length, expected.length)
  expected.forEach((v, i) => assert.ok(Math.abs(v - actual[i]) < 1e-6))
}
test('nested group order is independent of storage order, drag writes local coordinates', () => {
  const tree = hierarchy(items)
  const node = tree.nodes.get('c')
  assert.deepEqual(node.ancestors, ['a', 'b'])
  close(node.world.position, [4, 0, -1])
  const moved = localEdit(node, { ...node.world, position: [6, 1, -1] })
  close(moved.position, [0, 0.5, 2])
  assert.ok(!('matrix' in moved))
  const vertex = batch([
    { instance: node.world, geometry: { position: [1, 0, 0], normal: [0, 0, 1], pigment: [1, 2, 3, 4] } },
  ])
  close(vertex.position, [4, 0, -3])
  close(vertex.normal, [1, 0, 0])
})
test('reparent preserves world TRS, prevents cycles and refuses shear', () => {
  const tree = hierarchy(items)
  const out = reparent(tree, 'c', undefined)
  close(hierarchy([out]).order[0].matrix, tree.nodes.get('c').world.matrix)
  assert.throws(() => reparent(tree, 'a', 'b'))
  const warped = hierarchy([
    { ...group, scale: [1, 2, 1] },
    { ...grass, rotation: [0.5, 0, 0], parent: 'a' },
  ])
  assert.throws(() => reparent(warped, 'c'), /斜切/)
})
test('group duplicates remap children, export and schema enforce valid parent groups', () => {
  const copies = copyGroup(hierarchy(items), 'a')
  assert.equal(copies.length, 3)
  assert.equal(copies[2].parent, copies[1].id)
  const doc = toGame({ ...editorScene(), instances: [...items, ...copies] })
  const objects = doc.scenes[doc.entryScene].objects
  assert.equal(objects[0].primitive, 'tuft')
  assert.equal(objects[1].parent, 'a')
  for (const parent of ['unknown', 'b', 'c', 'a']) {
    objects[2].parent = parent
    assert.equal(gameSchema.safeParse(doc).success, false)
  }
})
test('placement handles distinguish the center, lift, yaw and proportional scaling', () => {
  const pick = (x, y) =>
    hitHandle({ center: [0, 0], mode: 'place', ppm: 20, vectors: [[], [[0, -80]]] }, [x, y])
  assert.deepEqual(pick(0, 0), { mode: 'position', index: -1 })
  close(dragHandle(group, pick(0, -70), [0, -20]).position, [2, 1, 1])
  close(dragHandle(group, pick(51, 0), [-51, -51], [0, -51]).rotation, [0, Math.PI, 0])
  close(dragHandle(group, pick(78, 0), [0, -100]).scale, [2 * Math.E, 2 * Math.E, 2 * Math.E])
})
