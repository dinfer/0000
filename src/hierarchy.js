import { Mat4, Transform, Quat, Vec3, Euler } from 'ogl'
import { applyTRS } from './batch.js'

export function hierarchy(items) {
  const nodes = new Map(items.map((item) => [item.id, { item, children: [] }]))
  const roots = []
  for (const node of nodes.values()) {
    const parent = nodes.get(node.item.parent)
    if (parent) parent.children.push(node)
    else roots.push(node)
  }
  const order = []
  function visit(node, parent, ancestors) {
    const local = applyTRS(new Transform(), node.item)
    const matrix = parent ? new Mat4().multiply(parent.matrix, local) : local
    const world = {
      ...node.item,
      matrix,
      ancestors,
      position: [matrix[12], matrix[13], matrix[14]],
      parentMatrix: parent?.matrix,
    }
    Object.assign(node, { world, ancestors })
    order.push(world)
    for (const child of node.children) visit(child, world, [...ancestors, node.item.id])
  }
  for (const root of roots) visit(root, null, [])
  return { nodes, roots, order }
}

// Convert world-space translation back to local coordinates without decomposing a sheared matrix.
export function localEdit(node, result) {
  const { item, world } = node
  const next = { ...item, rotation: result.rotation, scale: result.scale }
  if (result.position !== world.position) {
    next.position = world.parentMatrix
      ? [...new Vec3(...result.position).applyMatrix4(new Mat4().inverse(world.parentMatrix))]
      : result.position
  }
  return next
}

export function reparent(tree, id, parent) {
  const node = tree.nodes.get(id)
  const target = tree.nodes.get(parent)
  if (parent && (!target?.item.group || parent === id || target.ancestors.includes(id)))
    throw Error('无法移入此分组')
  const matrix = target
    ? new Mat4().inverse(target.world.matrix).multiply(node.world.matrix)
    : node.world.matrix
  const q = new Quat(),
    pos = new Vec3(),
    size = new Vec3()
  matrix.decompose(q, pos, size)
  const angles = new Euler(0, 0, 0, 'XYZ').fromQuaternion(q)
  const item = { ...node.item, parent, position: [...pos], rotation: [...angles], scale: [...size] }
  const check = applyTRS(new Transform(), item)
  if (
    check.some(
      (v, i) => !Number.isFinite(v) || Math.abs(v - matrix[i]) > 1e-5 * Math.max(1, Math.abs(matrix[i])),
    )
  )
    throw Error('不同轴的缩放会造成斜切。请先将分组改为等比缩放。')
  return item
}

export function nextId(items, prefix) {
  let n = 1
  const ids = new Set(items.map((o) => o.id))
  while (ids.has(prefix + '-' + n)) n++
  return prefix + '-' + n
}
export function copyGroup(tree, id) {
  const copies = [],
    ids = new Map()
  for (const world of tree.order) {
    if (world.id !== id && !world.ancestors.includes(id)) continue
    const item = tree.nodes.get(world.id).item
    const copy = { ...item, id: nextId([...tree.order, ...copies], item.id.replace(/-\d+$/, '')) }
    ids.set(item.id, copy.id)
    if (world.id === id) {
      copy.group += ' 副本'
      copy.position = item.position.map((v, i) => (i === 0 ? v + 1 : v))
    } else copy.parent = ids.get(item.parent)
    copies.push(copy)
  }
  return copies
}
