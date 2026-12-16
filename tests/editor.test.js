import { test } from 'node:test'
import assert from 'node:assert/strict'
import { historyFor, reduceHistory } from '../src/history.js'
import { subjects, inspectionInstance, fit } from '../src/inspect.js'
import { createAssetCache } from '../src/assets.js'
const start = historyFor({ instances: [{ id: 'a' }], value: 0 })
const edit = (s, value, gesture) =>
  reduceHistory(s, { type: 'edit', gesture, change: (scene) => ({ ...scene, value }) })
const undo = (s) => reduceHistory(s, { type: 'undo' })
const redo = (s) => reduceHistory(s, { type: 'redo' })

test('drag changes form one step and editing after undo drops the redo branch', () => {
  const gesture = {}
  const result = edit(edit(edit(start, 1, gesture), 2, gesture), 3, gesture)
  assert.equal(undo(result).scene.value, 0)
  assert.equal(redo(undo(result)).scene.value, 3)
  const branch = edit(undo(result), 4)
  assert.equal(redo(branch).scene.value, 4)
  assert.equal(undo(edit(result, 5, {})).scene.value, 3)
})
test('undo restores selection after deleting the last object', () => {
  const empty = reduceHistory(start, { type: 'edit', change: (s) => ({ ...s, instances: [] }) })
  assert.equal(empty.selected, undefined)
  assert.equal(undo(empty).selected, 'a')
  assert.deepEqual(redo(undo(empty)).scene.instances, [])
})
test('history has a bounded memory footprint', () => {
  let state = start
  for (let i = 1; i <= 100; i++) state = edit(state, i)
  assert.equal(state.past.length, 60)
  for (let i = 0; i < 65; i++) state = undo(state)
  assert.equal(state.scene.value, 40)
})
test('every inspect link resolves to geometry and fits a portrait viewport', () => {
  const resolve = createAssetCache()
  for (const key of Object.keys(subjects)) {
    const [
      {
        geometry: { position },
      },
    ] = resolve([inspectionInstance(key)])
    const min = [Infinity, Infinity, Infinity],
      max = min.map((v) => -v)
    position.forEach((v, i) => {
      min[i % 3] = Math.min(min[i % 3], v)
      max[i % 3] = Math.max(max[i % 3], v)
    })
    const scale = max.map((v, i) => v - min[i])
    const ppm = fit({ scale }, 320, 290, { yaw: 0, tilt: 0 })
    assert.ok(ppm > 0 && Number.isFinite(ppm), key)
    assert.ok(scale[0] * ppm < 320 && scale[1] * ppm < 290, key)
  }
  assert.equal(inspectionInstance('invalid'), null)
})
