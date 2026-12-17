import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundDelta, newInstance, saveScene, loadScene, toGame } from '../src/sceneData.js'
import { game } from '../src/config/game.js'
import seed from '../src/scene.json' with { type: 'json' }

test('a duplicate keeps the source transform and has a distinct id and location', () => {
  const source = {
    id: 'house-1',
    asset: 'residence',
    position: [0, 0, 0],
    scale: [0.8, 0.8, 0.8],
    rotation: [0.4, 1.3, 0.2],
  }
  const second = newInstance([source], source.asset, source)
  const third = newInstance([source, second], source.asset, source)
  assert.equal(new Set([source, second, third].map((o) => o.id)).size, 3)
  assert.notDeepEqual(source.position, second.position)
  assert.notDeepEqual(second.position, third.position)
  assert.deepEqual(second.rotation, source.rotation)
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
  assert.deepEqual(toGame(scene), game)
  const empty = { ...scene, instances: [] }
  saveScene(empty)
  assert.deepEqual(loadScene(), empty)
})

test('v1 phone drafts keep object transforms, roof, paint and game camera through export', (t) => {
  const scene = structuredClone(seed)
  scene.instances[1].yaw = 0.7
  scene.params = { zoom: 1.25, lift: 0.8, tiles: 26, materials: { tile: { wet: 0.3 } } }
  const old = JSON.stringify({ base: JSON.stringify(seed), scene })
  const store = new Map([['moju-scene-v1', old]])
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  t.after(() => delete globalThis.localStorage)
  const draft = loadScene('village')
  saveScene(draft, 'village')
  assert.equal(store.get('moju-scene-v1'), old)
  const doc = toGame(loadScene('village'), 'village')
  assert.equal(doc.version, 2)
  assert.equal(doc.scenes.village.camera.zoom, 1.25)
  assert.deepEqual(doc.scenes.village.objects[1].rotation, [0, 0.7, 0])
  assert.deepEqual(doc.scenes.village.objects[3].scale, seed.instances[3].scale)
  assert.deepEqual(doc.materials.tile, { ...game.materials.tile, wet: 0.3 })
  const get = (k) => doc.models.residence.children.find((c) => c.primitive === k).params
  assert.equal(get('roof').tiles, 26)
  assert.equal(get('walls').lift, 0.8)
  assert.equal(get('roof').lift, 0.8)
})

test('market and the previously published single house retain separate editable drafts', (t) => {
  const store = new Map()
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  t.after(() => delete globalThis.localStorage)
  const village = loadScene('village')
  village.instances[0].position = [1, 2, 3]
  const base = JSON.stringify({
    ...game,
    entryScene: 'village',
    models: { residence: game.models.residence },
    scenes: { village: game.scenes.village },
  })
  store.set('moju-game-v2', JSON.stringify({ base, scene: village }))
  const market = loadScene('market')
  const guest = market.instances.find((o) => o.asset === 'walker')
  guest.params.canopyColor = 2
  saveScene(market, 'market')
  assert.deepEqual(loadScene('village'), village)
  assert.deepEqual(loadScene('market'), market)
  const doc = toGame(market, 'market')
  assert.equal(doc.scenes.market.objects.find((o) => o.id === guest.id).params.canopyColor, 2)
  assert.deepEqual(doc.scenes.village, game.scenes.village)
})
