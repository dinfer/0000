import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundDelta, newInstance, saveScene, loadScene } from '../src/sceneData.js'
import seed from '../src/scene.json' with { type: 'json' }

test('a duplicate keeps the source transform and has a distinct id and location', () => {
  const source = { id: 'house-1', asset: 'residence', position: [0, 0, 0], scale: [0.8, 0.8, 0.8], yaw: 1.3 }
  const second = newInstance([source], source.asset, source)
  const third = newInstance([source, second], source.asset, source)
  assert.equal(new Set([source, second, third].map((o) => o.id)).size, 3)
  assert.notDeepEqual(source.position, second.position)
  assert.notDeepEqual(second.position, third.position)
  assert.equal(second.yaw, source.yaw)
  assert.deepEqual(second.scale, source.scale)
})
test('ground drag accounts for orbit and zoom', () => {
  const [x, z] = groundDelta(20, 10, 20, { yaw: Math.PI / 2, tilt: Math.PI / 6 })
  assert.ok(Math.abs(x - 1) < 1e-6 && Math.abs(z + 1) < 1e-6)
})
test('the same scene document can be saved and restored, including an empty scene', (t) => {
  const store = new Map()
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  t.after(() => delete globalThis.localStorage)
  const scene = loadScene()
  assert.deepEqual(scene.instances, seed.instances)
  const empty = { ...scene, instances: [] }
  saveScene(empty)
  assert.deepEqual(loadScene(), empty)
})
