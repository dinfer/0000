import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findAssets, properties, changeAxis, vectorOf } from '../src/inspector.js'
import { historyFor, reduceHistory } from '../src/history.js'

test('asset search filters category, localized name and case insensitive id', () => {
  assert.deepEqual(
    findAssets('植被', ' TREE ').map((v) => v.id),
    ['bareTree'],
  )
  assert.deepEqual(findAssets('模型', '草'), [])
  assert.equal(findAssets('全部', '草丛')[0].id, 'tuft')
})

test('instance parameters are distinct from shared residence parameters', () => {
  assert.deepEqual(
    properties('tuft').items.map((v) => v[0]),
    ['height'],
  )
  assert.deepEqual(
    properties('bareTree').items.map((v) => v[0]),
    ['depth'],
  )
  assert.equal(properties('roof').shared, false)
  assert.equal(properties('residence').shared, true)
  assert.deepEqual(properties('residence').items, properties('roof').items)
  assert.deepEqual(properties('frame').items, [])
})

test('editing one axis keeps the other axes and original snapshot intact', () => {
  const original = { rotation: [0.23, 0.6, -0.7] }
  const item = changeAxis(original, 'rotation', 2, 90)
  assert.deepEqual(item.rotation, [0.23, 0.6, Math.PI / 2])
  assert.equal(vectorOf(item, 'rotation')[2], 90)
  assert.deepEqual(changeAxis(item, 'scale', 1, 2).scale, [1, 2, 1])
  assert.deepEqual(original.rotation, [0.23, 0.6, -0.7])
})

test('deselection survives unrelated edits without consuming history', () => {
  const state = historyFor({ instances: [{ id: 'a' }] })
  const clear = reduceHistory(state, { type: 'select', id: undefined })
  assert.equal(clear.past.length, 0)
  assert.equal(reduceHistory(clear, { type: 'edit', change: (s) => ({ ...s }) }).selected, undefined)
})
