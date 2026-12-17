import test from 'node:test'
import assert from 'node:assert/strict'
import { createAssetCache } from '../src/assets.js'
import { boundsOf, chooseLevel, createLodSelector, projectedScale } from '../src/lod.js'

test('hysteresis on both boundaries and direct jumps', () => {
  let level
  const levels = [210, 200, 190, 210, 220, 140, 134, 150, 156, 220, 80, 300].map(
    (px) => (level = chooseLevel(px, 205, 145, level)),
  )
  assert.deepEqual(levels, [0, 0, 1, 1, 0, 1, 2, 2, 1, 0, 2, 0])
})

test('project scale including shear and camera orientation, ignoring translation', () => {
  const world = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 4, 0, 10, 0, 200, 1]
  assert.equal(projectedScale(world, 0, 0), 1)
  assert.equal(projectedScale(world, Math.PI / 2, 0), 4)
  world[4] = 1
  assert.ok(Math.abs(projectedScale(world, 0, 0) - (1 + Math.sqrt(5)) / 2) < 1e-6)
})

test('forced comparison preserves automatic history for each instance', () => {
  const select = createLodSelector()
  const scene = [
    { id: 'a', asset: 'tuft' },
    { id: 'b', asset: 'tuft', params: { height: 1 } },
  ]
  const camera = { yaw: 0, tilt: 0 }
  assert.deepEqual(select(scene, 40, camera), [1, 0])
  assert.deepEqual(select(scene, 46, { ...camera, lod: 2 }), [2, 2])
  assert.deepEqual(select([...scene].reverse(), 46, camera), [0, 1])
})

test('prototypes are shared per level and shape, without modifying editable data', () => {
  const resolve = createAssetCache()
  const scene = [
    { asset: 'residence' },
    { asset: 'residence' },
    { asset: 'residence', params: { lift: 0.45 } },
  ]
  const before = structuredClone(scene)
  const [a, b, c] = resolve(scene, {}, [1, 1, 1])
  assert.equal(a.geometry, b.geometry)
  assert.notEqual(a.geometry, c.geometry)
  assert.notEqual(resolve(scene)[0].geometry, a.geometry)
  assert.equal(resolve(scene, {}, [1, 2, 2])[0].geometry, a.geometry)
  assert.deepEqual(scene, before)
})

test('geometry budgets, local bounds, base anchor and material channels', () => {
  const resolve = createAssetCache()
  for (const [asset, budget] of Object.entries({
    residence: [21754, 4528, 2420],
    bareTree: [4460, 1778, 496],
    tuft: [300, 156, 84],
    window: [192, 120, 48],
    roof: [17654, 1948, 736],
  })) {
    let reference, ids
    for (const [level, limit] of budget.entries()) {
      const [{ geometry: g }] = resolve([{ asset }], {}, [level])
      const faces = g.position.length / 9
      assert.ok(faces > 0 && faces <= limit, asset + ' ' + faces)
      assert.equal(g.paintCoord.byteLength, faces * 3 * 16)
      assert.ok(g.paintCoord.every(Number.isFinite))
      const materials = new Set(g.pigment.filter((_, i) => i % 4 === 3))
      ids ??= materials
      assert.deepEqual(materials, ids)
      const bounds = boundsOf(g.position)
      reference ??= bounds
      const tolerance = asset === 'bareTree' ? 0.16 : asset === 'tuft' ? 0.06 : asset === 'roof' ? 0.05 : 0.03
      for (const key of ['center', 'scale'])
        bounds[key].forEach((v, i) =>
          assert.ok(Math.abs(v - reference[key][i]) < tolerance, asset + ' ' + key + i),
        )
      // The removed rafter has a 47 mm radius below the eave.
      const base = (b) => b.center[1] - b.scale[1] / 2
      assert.ok(Math.abs(base(bounds) - base(reference)) < (asset === 'roof' ? 0.047 : 0.03), asset)
    }
  }
})

test('street props have finite local geometry within each LOD budget', () => {
  const resolve = createAssetCache()
  const budgets = {
    teahouse: [4468, 2600, 1396],
    gardenWall: [3044, 1628, 564],
    walker: [350, 350, 186],
    pine: [5790, 3510, 2250],
    stall: [514, 514, 244],
    swallows: [96, 96, 96],
  }
  for (const [asset, budget] of Object.entries(budgets)) {
    for (const [lod, limit] of budget.entries()) {
      const [{ geometry: g }] = resolve([{ asset }], {}, [lod])
      assert.ok(g.position.length > 0 && g.position.length / 9 <= limit, asset)
      for (const data of [g.position, g.normal, g.paintCoord]) assert.ok(data.every(Number.isFinite))
    }
  }
})
