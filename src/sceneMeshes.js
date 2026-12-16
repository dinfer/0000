import { Geometry, Mesh, Transform, Raycast } from 'ogl'
import { createAssetCache } from './assets'
import { batch, applyTRS } from './batch'

// Share prototypes while arranging objects. Rebuild the static batch on leaving the editor.
export function createMeshes(gl, program, stats) {
  const root = new Transform()
  const resolve = createAssetCache()
  const ray = new Raycast()
  let geometries = new Map()
  let lastItems, lastKey
  function geometry(data) {
    return new Geometry(gl, {
      position: { size: 3, data: data.position },
      normal: { size: 3, data: data.normal },
      pigment: { size: 4, type: gl.UNSIGNED_BYTE, normalized: true, data: data.pigment },
    })
  }
  function clear() {
    while (root.children.length) root.children[0].setParent(null)
    for (const g of geometries.values()) g.remove()
    geometries.clear()
  }
  function update({ instances, editing, lift, pitch, tiles, inspect, selected }) {
    if (!instances.length) {
      clear()
      lastItems = instances
      lastKey = null
      return
    }
    const key = JSON.stringify([editing, lift, pitch, tiles, instances.map((o) => [o.id, o.asset, o.params])])
    if (key !== lastKey || (!editing && instances !== lastItems)) {
      clear()
      const parts = resolve(instances, {
        residence: { lift, pitch, tiles },
        ...(inspect && { roof: { lift, pitch, tiles }, walls: { lift, pitch } }),
      })
      const sources = editing ? parts : [{ geometry: batch(parts) }]
      for (const part of sources) {
        if (!geometries.has(part.geometry)) geometries.set(part.geometry, geometry(part.geometry))
        const mesh = stats.track(new Mesh(gl, { geometry: geometries.get(part.geometry), program }))
        mesh.instanceId = part.instance?.id
        mesh.onBeforeRender(() => {
          program.uniforms.selectedMesh.value = mesh.highlight ? 1 : 0
        })
        mesh.setParent(root)
      }
      lastKey = key
    }
    if (editing) {
      root.children.forEach((mesh, i) => {
        mesh.highlight = mesh.instanceId === selected
        applyTRS(mesh, instances[i])
      })
    }
    lastItems = instances
  }
  function pick(camera, point) {
    ray.castMouse(camera, point)
    return ray.intersectMeshes(root.children, { cullFace: false, includeUV: false, includeNormal: false })[0]
      ?.instanceId
  }
  return { root, update, pick, dispose: clear }
}
