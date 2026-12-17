import { Geometry, Mesh, Transform, Raycast } from 'ogl'
import { createAssetCache } from './assets'
import { boundsOf, createLodSelector } from './lod.js'
import { batch, applyTRS } from './batch'

// Share prototypes while arranging objects. Rebuild the static batch on leaving the editor.
export function createMeshes(gl, program, stats) {
  const root = new Transform()
  const resolve = createAssetCache()
  const selectLevels = createLodSelector()
  let previewKey, previewBounds, summary
  function overrides({ lift, pitch, tiles, inspect }) {
    return {
      residence: { lift, pitch, tiles },
      ...(inspect && { roof: { lift, pitch, tiles }, walls: { lift, pitch } }),
    }
  }
  function inspectBounds(settings) {
    const { inspect, lift, pitch, tiles, instances } = settings
    const key = JSON.stringify([inspect, lift, pitch, tiles])
    if (key !== previewKey) {
      const [{ geometry, instance }] = resolve(instances, overrides(settings))
      previewBounds = boundsOf(geometry.position)
      previewBounds.center = previewBounds.center.map((v, i) => v + instance.position[i])
      previewKey = key
    }
    return previewBounds
  }
  const ray = new Raycast()
  let geometries = new Map()
  let lastItems, lastKey, lastInputs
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
  function update(settings, ppm) {
    const { instances: all, editing, lift, pitch, tiles, selected } = settings
    const inputs = [
      editing,
      lift,
      pitch,
      tiles,
      settings.inspect,
      selected,
      ppm,
      settings.yaw,
      settings.tilt,
      settings.lod,
    ]
    if (all === lastItems && inputs.every((value, i) => value === lastInputs[i])) return summary
    lastInputs = inputs
    const instances = all.filter((o) => !o.group)
    if (!instances.length) {
      clear()
      lastItems = all
      lastKey = null
      selectLevels([], ppm, settings)
      summary = { counts: [0, 0, 0], faces: 0, bytes: 0 }
      return summary
    }
    const levels = selectLevels(instances, ppm, settings)
    const key = JSON.stringify([
      levels,
      editing,
      lift,
      pitch,
      tiles,
      instances.map((o) => [o.id, o.asset, o.params]),
    ])
    if (key !== lastKey || (!editing && all !== lastItems)) {
      while (root.children.length) root.children[0].setParent(null)
      const parts = resolve(instances, overrides(settings), levels)
      const counts = [0, 0, 0]
      for (const level of levels) counts[level]++
      const sources = editing ? parts : [{ geometry: batch(parts) }]
      const active = new Set(sources.map((p) => p.geometry))
      const faces = parts.reduce((n, p) => n + p.geometry.position.length / 9, 0)
      let bytes = 0
      for (const g of active)
        bytes += g.position.byteLength + g.normal.byteLength + g.paintCoord.byteLength + g.pigment.byteLength
      summary = { counts, faces, bytes }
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
    return summary
  }
  function pick(camera, point) {
    ray.castMouse(camera, point)
    return ray.intersectMeshes(root.children, { cullFace: false, includeUV: false, includeNormal: false })[0]
      ?.instanceId
  }
  return { root, inspectBounds, update, pick, dispose: clear }
}
