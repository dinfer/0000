import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createAssetCache } from '../src/assets.js'
import { batch } from '../src/batch.js'
import { materials, paintTable } from '../src/materials.js'

// Keep the regression fixture independent of the editable composition.
const instances = ['residence', 'bareTree', ...Array(7).fill('tuft')].map((asset) => ({
  asset,
  position: [0, 0, 0],
}))

test('roof adjustments regenerate only the house, grass shares one prototype', () => {
  const resolve = createAssetCache()
  const original = resolve(instances)
  const changed = resolve(instances, { residence: { tiles: 22 } })
  assert.ok(original.slice(2).every((part) => part.geometry === original[2].geometry))
  assert.ok(changed[0].geometry.position.length < original[0].geometry.position.length)
  for (let i = 1; i < instances.length; i++) assert.equal(changed[i].geometry, original[i].geometry)
})

test('instances transform independently without changing the prototype', () => {
  const parts = createAssetCache()([
    { asset: 'tuft', position: [0, 0, 0] },
    { asset: 'tuft', position: [1, 2, 3], scale: [2, 3, 1], rotation: [0, Math.PI / 2, 0] },
  ])
  const { position, normal } = batch(parts)
  const local = parts[0].geometry.position
  assert.deepEqual(position.slice(0, local.length), local)
  for (let i = 0; i < local.length; i += 3) {
    const offset = local.length + i
    assert.ok(Math.abs(position[offset] - 1 - local[i + 2]) < 1e-5)
    assert.ok(Math.abs(position[offset + 1] - 2 - 3 * local[i + 1]) < 1e-5)
    assert.ok(Math.abs(position[offset + 2] - 3 + 2 * local[i]) < 1e-5)
    assert.ok(Math.abs(Math.hypot(...normal.slice(offset, offset + 3)) - 1) < 1e-5)
  }
})

test('default study retains geometry budget and a single material id per triangle', () => {
  const { position, pigment } = batch(createAssetCache()(instances))
  assert.equal(position.length / 9, 28314)
  assert.equal(pigment.length, (position.length / 3) * 4)
  const ids = new Set()
  for (let i = 3; i < pigment.length; i += 12) {
    ids.add(pigment[i])
    assert.equal(pigment[i], pigment[i + 4])
    assert.equal(pigment[i], pigment[i + 8])
  }
  assert.deepEqual(ids, new Set(Object.values(materials).map((m) => m.id)))
})

test('lattice overrides leave all other settings unchanged', () => {
  const base = paintTable()
  const index = materials.lattice.id * 3
  assert.equal(base[index], 0.05)
  const changed = paintTable({ lattice: { wet: 1 } })
  base[index] = 1
  assert.deepEqual(changed, base)
})

test('side plaster continues from the gable to the foundation without a horizontal seam', () => {
  const { position, pigment } = createAssetCache()(instances)[0].geometry
  for (const side of [-3, 3]) {
    let strips = 0
    for (let i = 0; i < position.length; i += 9) {
      if (pigment[(i / 3) * 4 + 3] !== materials.plaster.id) continue
      if (![0, 3, 6].every((k) => position[i + k] === side && Math.abs(position[i + k + 2] + 0.25) < 1.74))
        continue
      const heights = [position[i + 1], position[i + 4], position[i + 7]]
      assert.ok(Math.min(...heights) < 1 && Math.max(...heights) > 5.3)
      strips++
    }
    assert.ok(strips > 0)
  }
})
