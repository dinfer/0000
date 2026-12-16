import { assets } from './assets.js'
export const view = { yaw: 0.52, tilt: 0.24, zoom: 1 }
export const defaults = {
  ...view,
  mode: 3,
  ...assets.residence.params,
  materials: {},
  ink: 0.86,
  wet: 0.63,
  paper: 0.45,
  haze: 0.8,
  light: 0.78,
}
export const shapeControls = [
  ['lift', '起翘', 0, 0.96],
  ['pitch', '屋高', 0.85, 2.35],
  ['tiles', '瓦垄', 20, 64, 2],
]
export const cameraControls = [['zoom', '缩放', 0.56, 2.35]]
export const inkControls = [
  ['ink', '墨线', 0, 2],
  ['wet', '晕染', 0, 1.5],
  ['paper', '纸纹', 0, 2],
  ['haze', '远山', 0, 1],
  ['light', '灯火', 0, 2],
]
