import { Geometry, Mesh, Transform, Raycast } from 'ogl'
import { createAssetCache } from './assets'
import { boundsOf, createLodSelector } from './lod.js'
import { batch, applyTRS } from './batch'

import { groupInstances, packMatrices } from './instances.js'
export function createMeshes(gl, program, stats, instancedProgram) {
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
  let lastItems, lastKey, lastInputs, parts, lastStrategy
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
  function drawGroups(planes) {
    const groups = groupInstances(parts, planes)
    for (const [data, g] of geometries) {
      if (!groups.has(data) || groups.get(data).capacity > g.attributes.instanceMatrix.count) {
        g.mesh.setParent(null)
        g.remove()
        geometries.delete(data)
      }
    }
    let submitted = 0
    for (const [data, { capacity, matrices }] of groups) {
      let g = geometries.get(data)
      if (!g) {
        g = geometry(data)
        g.addAttribute('instanceMatrix', {
          size: 16,
          data: new Float32Array(capacity * 16),
          instanced: 1,
          usage: gl.DYNAMIC_DRAW,
        })
        g.mesh = stats.track(new Mesh(gl, { geometry: g, program: instancedProgram(), frustumCulled: false }))
        g.mesh.onBeforeRender(() => {
          g.mesh.program.uniforms.selectedMesh.value = 0
        })
        g.mesh.setParent(root)
        geometries.set(data, g)
      }
      const attr = g.attributes.instanceMatrix
      if (packMatrices(attr.data, matrices)) attr.needsUpdate = true
      g.setInstancedCount(matrices.length)
      g.mesh.visible = matrices.length > 0
      submitted += matrices.length
    }
    return submitted
  }
  function update(settings, ppm, camera, width, height) {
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
      settings.strategy,
      settings.centerX,
      settings.centerY,
      settings.centerZ,
      width,
      height,
    ]
    if (all === lastItems && inputs.every((value, i) => value === lastInputs[i])) return summary
    lastInputs = inputs
    const instances = all.filter((o) => !o.group)
    if (!instances.length) {
      clear()
      lastItems = all
      resolve([])
      parts = null
      lastKey = null
      selectLevels([], ppm, settings)
      summary = { counts: [0, 0, 0], faces: 0, bytes: 0 }
      return summary
    }
    // Keep the single draw for small scenes. Editing needs pickable meshes.
    const strategy = editing
      ? 'edit'
      : settings.stress
        ? settings.strategy
        : instances.length > 9
          ? 2
          : 'batch'
    if (strategy !== lastStrategy) {
      clear()
      lastStrategy = strategy
      lastKey = null
    }
    const levels = selectLevels(instances, ppm, settings)
    const key = [lift, pitch, tiles, ...levels].join('/')
    const rebuild = key !== lastKey || all !== lastItems
    if (rebuild) {
      parts = resolve(instances, overrides(settings), levels)
      const counts = [0, 0, 0]
      for (const level of levels) counts[level]++
      const faces = parts.reduce((n, p) => n + p.geometry.position.length / 9, 0)
      summary = { counts, faces, bytes: 0, submitted: parts.length }
      lastKey = key
    }
    if (strategy === 1 || strategy === 2) {
      const submitted = drawGroups(strategy === 2 ? camera.frustum : null)
      summary = { ...summary, submitted }
    } else if (rebuild) {
      const sources = strategy === 'batch' ? [{ geometry: batch(parts) }] : parts
      const active = new Set(sources.map((p) => p.geometry))
      for (const [data, g] of geometries)
        if (!active.has(data)) {
          g.remove()
          geometries.delete(data)
        }
      const previous = [...root.children]
      for (let i = 0; i < sources.length; i++) {
        const part = sources[i]
        if (!geometries.has(part.geometry)) geometries.set(part.geometry, geometry(part.geometry))
        const g = geometries.get(part.geometry)
        let mesh = previous[i]
        if (!mesh) {
          mesh = stats.track(new Mesh(gl, { geometry: g, program, frustumCulled: editing }))
          mesh.onBeforeRender(() => {
            program.uniforms.selectedMesh.value = mesh.highlight ? 1 : 0
          })
          mesh.setParent(root)
        }
        mesh.geometry = g
        mesh.instanceId = part.instance?.id
      }
      for (const mesh of previous.slice(sources.length)) mesh.setParent(null)
    }
    if (rebuild) {
      for (const g of geometries.values())
        for (const attr of Object.values(g.attributes)) summary.bytes += attr.data.byteLength
    }
    if (editing || (strategy === 0 && rebuild)) {
      root.children.forEach((mesh, i) => {
        const item = instances[i]
        mesh.highlight = editing && (mesh.instanceId === selected || item.ancestors?.includes(selected))
        mesh.matrixAutoUpdate = !item.matrix
        if (item.matrix) {
          if (mesh.matrix.every((v, i) => v === item.matrix[i])) return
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
