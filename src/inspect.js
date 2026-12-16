import { view } from './settings.js'

import { game } from './config/game.js'
import { primitives } from './config/primitives.js'
export const subjects = Object.fromEntries(
  Object.entries({ ...game.models, ...primitives }).map(([key, v]) => [key, v.name]),
)
export function inspectionInstance(subject) {
  if (!Object.hasOwn(subjects, subject)) return null
  return { id: 'inspect', asset: subject, position: subject === 'lantern' ? [1.54, 0, 0] : [0, 0, 0] }
}
export function inspectionView(subject) {
  return {
    ...view,
    yaw: subject === 'window' ? 0.12 : 0.52,
    tilt: subject === 'roof' ? 0.63 : subject === 'window' ? 0.07 : 0.24,
  }
}

// Project the local bounding box onto the camera's right/up axes.
export function fit(bounds, width, height, { yaw, tilt }) {
  const [x, y, z] = bounds.scale
  const horizontal = x * Math.abs(Math.cos(yaw)) + z * Math.abs(Math.sin(yaw))
  const depth = x * Math.abs(Math.sin(yaw)) + z * Math.abs(Math.cos(yaw))
  const vertical = y * Math.cos(tilt) + depth * Math.sin(tilt)
  return 0.77 * Math.min(width / horizontal, height / vertical)
}
