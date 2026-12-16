import { cameraSchema, renderSchema, environment, materialSchema } from './config/game.js'
import { controls, primitives } from './config/primitives.js'
import { roofDefaults } from './assets.js'

export const view = cameraSchema.parse({})
export const defaults = { ...view, ...renderSchema.parse({}), ...roofDefaults, materials: {} }
export const environmentDefaults = Object.fromEntries(Object.keys(environment).map((k) => [k, defaults[k]]))
export const environmentControls = controls(environment)
export const shapeControls = controls(primitives.roof.schema.shape)
export const cameraControls = controls({ zoom: cameraSchema.shape.zoom })
const { ink, wet, paper, haze, light } = renderSchema.shape
export const inkControls = controls({ ink, wet, paper, haze, light })
export const multipliers = controls(materialSchema.shape)
