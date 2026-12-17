import { hierarchy } from './hierarchy.js'

export const streets = { street9: 3, street49: 7 }
export const strategies = ['逐个绘制', '实例化', '实例化＋剔除']

// A deterministic workload, never inserted into the editable document.
export function street(side) {
  const items = []
  const half = (side - 1) / 2
  for (let z = -half; z <= half; z++) {
    for (let x = -half; x <= half; x++) {
      const id = 'lot-' + x + '/' + z
      const size = [0.43, 0.51, 0.57][(x + z + 12) % 3]
      items.push({
        id,
        group: '宅院',
        position: [5.5 * x, 0, 5 * z],
        rotation: [0, x % 2 ? Math.PI : 0, 0],
        scale: [size, size, size],
      })
      function add(asset, offset, depth) {
        items.push({ id: id + '/' + asset + offset, parent: id, asset, position: [offset, 0, depth] })
      }
      add('residence', 0, 0)
      add('bareTree', -3.8, 2.3)
      add('tuft', -2.6, 3)
      add('tuft', 2.2, 2.7)
      add('tuft', 2.8, 2.5)
    }
  }
  return hierarchy(items).order
}
