import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createAssetCache } from '../src/assets.js'
import { batch } from '../src/batch.js'
import { hierarchy } from '../src/hierarchy.js'
import { paintCoordinates } from '../src/paintCoordinates.js'

test('all faces drop the dominant local normal component before projection', () => {
  const resolve = createAssetCache()
  for (const asset of ['walls', 'roof', 'bareTree', 'tuft']) {
    const [{ geometry }] = resolve([{ asset }])
    const { position, normal, paintCoord } = geometry
    for (let i = 0, j = 0; i < position.length; i += 3, j += 4) {
      const drop = paintCoord[j + 3]
      assert.equal(drop, paintCoord[j - (j % 12) + 3])
      for (let axis = 0; axis < 3; axis++) {
        assert.equal(paintCoord[j + axis], position[i + axis])
        assert.ok(Math.abs(normal[i + drop]) >= Math.abs(normal[i + axis]))
      }
    }
  }
})

test('paint coordinates survive nested TRS and static batching without resampling', () => {
  const tree = hierarchy([
    { id: 'g', group: 'test', position: [4, 0, -3], rotation: [0, 0.4, 0], scale: [1, 1.3, 1] },
    { id: 'a', asset: 'walls', position: [0, 0, 0] },
    { id: 'b', asset: 'walls', parent: 'g', rotation: [0, Math.atan(1 / 0.97), 0] },
  ])
  const parts = createAssetCache()(tree.order.filter((o) => o.asset))
  const local = parts[0].geometry
  const merged = batch(parts)
  assert.equal(local, parts[1].geometry)
  assert.notDeepEqual(merged.position.subarray(0,local.position.length), local.position)
  assert.deepEqual(merged.paintCoord.subarray(0, local.paintCoord.length), local.paintCoord)
  assert.deepEqual(merged.paintCoord.subarray(local.paintCoord.length), local.paintCoord)
})

test('residence part transforms are baked before paint coordinates are assigned', () => {
  const [{ geometry }] = createAssetCache()([{ asset: 'residence' }])
  assert.deepEqual(geometry.paintCoord, paintCoordinates(geometry))
})
