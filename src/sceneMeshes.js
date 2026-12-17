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
      paintCoord: { size: 4, data: data.paintCoord },
      normal: { size: 3, data: data.normal },
      pigment: { size: 4, type: gl.UNSIGNED_BYTE, normalized: true, data: data.pigment },
    })
  }
  function clear() {
    while (root.children.length) root.children[0].setParent(null)
    for (const g of geometries.values()) g.remove()
    geometries.clear()
  }
  function update({ instances: all, editing, lift, pitch, tiles, inspect, selected }) {
    const instances = all.filter((o) => !o.group)
    if (!instances.length) {
      clear()
      lastItems = all
      lastKey = null
      return
    }
    const key = JSON.stringify([editing, lift, pitch, tiles, instances.map((o) => [o.id, o.asset, o.params])])
    if (key !== lastKey || (!editing && all !== lastItems)) {
      while (root.children.length) root.children[0].setParent(null)
      const parts = resolve(instances, {
        residence: { lift, pitch, tiles },
        ...(inspect && { roof: { lift, pitch, tiles }, walls: { lift, pitch } }),
      })
      const sources = editing ? parts : [{ geometry: batch(parts) }]
      const active = new Set(sources.map((p) => p.geometry))
      for (const [data, g] of geometries)
        if (!active.has(data)) {
          g.remove()
          geometries.delete(data)
        }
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
        const item = instances[i]
        mesh.highlight = mesh.instanceId === selected || item.ancestors?.includes(selected)
        mesh.matrixAutoUpdate = !item.matrix
        if (item.matrix) {
          mesh.matrix.copy(item.matrix)
          mesh.worldMatrixNeedsUpdate = true
        } else applyTRS(mesh, item)
      })
    }
    lastItems = all
  }
  function pick(camera, point) {
    ray.castMouse(camera, point)
    return ray.intersectMeshes(root.children, { cullFace: false, includeUV: false, includeNormal: false })[0]
      ?.instanceId
  }
  return { root, update, pick, dispose: clear }
}
