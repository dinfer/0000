import { view } from './settings.js'

export const subjects = {
  residence: '民居',
  bareTree: '枯树',
  tuft: '草丛',
  roof: '屋顶',
  walls: '墙体',
  foundation: '地基',
  frame: '木构',
  openings: '门窗',
  window: '单窗',
  lantern: '灯笼',
}
export function inspectionInstance(subject) {
  if (!Object.hasOwn(subjects, subject)) return null
  const whole = ['residence', 'bareTree', 'tuft'].includes(subject)
  return {
    id: 'inspect',
    asset: whole ? subject : 'residence',
    position: [0, 0, 0],
    params: whole ? {} : { part: subject },
  }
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
