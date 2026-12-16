import * as z from 'zod'
import { materialIds } from './materialIds.js'
import { primitives, slider } from './primitives.js'
import seed from '../game.json' with { type: 'json' }

export const cameraSchema = z.strictObject({
  yaw: z.number().default(0.52).describe('水平角，弧度'),
  tilt: z.number().min(0.02).max(1.2).default(0.24).describe('俯角，弧度'),
  zoom: slider('缩放', '正交相机倍率', 1, 0.56, 2.35),
  centerX: z.number().default(-0.93),
  centerY: z.number().default(3.1),
  centerZ: z.number().default(0),
})
export const environment = {
  mountainY: slider('山高', '远山高度', 0, -5, 4),
  relief: slider('起伏', '山形起伏倍率', 1, 0, 1.6),
  spacing: slider('层距', '山层间隔', 0.8, 0.1, 2),
  haze: slider('浓度', '远山墨色浓度', 0.8, 0, 1),
  sunY: slider('日高', '太阳高度', 4.32, -3, 7.5),
  sunAngle: slider('方位', '太阳水平角', 0.804, -3.14, 3.14, 0.01, 'rad'),
  sunSize: slider('日径', '太阳尺寸', 0.69, 0, 1.4),
}
export const renderSchema = z.strictObject({
  mode: z.int().min(0).max(3).default(3).describe('渲染模式索引'),
  ...environment,
  ink: slider('墨线', '全局描线强度', 0.86, 0, 2),
  wet: slider('晕染', '全局晕染强度', 0.63, 0, 1.5),
  paper: slider('纸纹', '纸面颗粒强度', 0.45, 0, 2),
  light: slider('灯火', '暖光强度', 0.78, 0, 2),
})
export const materialSchema = z.strictObject({
  wet: slider('晕染', '晕染倍率', 1, 0, 1.5),
  ink: slider('墨线', '墨线倍率', 1, 0, 1.5),
  grain: slider('颗粒', '颗粒倍率', 1, 0, 1.5),
})
const id = z.string().min(1)
const vector = (axis) => z.tuple([axis, axis, axis])
const trs = {
  id,
  position: vector(z.number()).default([0, 0, 0]).describe('局部位移 XYZ，米'),
  rotation: vector(z.number()).default([0, 0, 0]).describe('XYZ 欧拉角，弧度'),
  scale: vector(z.number().positive()).default([1, 1, 1]).describe('各轴缩放倍率'),
}
const primitiveWith = (fields) =>
  z.discriminatedUnion(
    'primitive',
    Object.values(primitives).map(({ type, schema }) =>
      z.strictObject({ ...fields, primitive: z.literal(type), params: schema.prefault({}) }),
    ),
  )
function unique(items) {
  return new Set(items.map((o) => o.id)).size === items.length
}
const primitive = primitiveWith(trs)
const node = { ...trs, parent: id.optional().describe('父分组 ID，省略时位于根目录') }
const model = z.strictObject({ name: id, children: z.array(primitive).min(1).refine(unique, '重复部件 ID') })
const scene = z.strictObject({
  camera: cameraSchema.prefault({}),
  render: renderSchema.prefault({}),
  objects: z
    .array(
      z.union([
        z.strictObject({ ...node, group: id }),
        z.strictObject({ ...node, model: id }),
        primitiveWith(node),
      ]),
    )
    .refine(unique, '重复实例 ID'),
})
const key = z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]*$/)
export const gameSchema = z
  .strictObject({
    version: z.literal(2),
    entryScene: id,
    materials: z.strictObject(Object.fromEntries(Object.keys(materialIds).map((k) => [k, materialSchema]))),
    models: z.record(key, model),
    scenes: z.record(key, scene),
  })
  .superRefine(({ entryScene, models, scenes }, ctx) => {
    const report = (path, message) => ctx.addIssue({ code: 'custom', path, message })
    if (!Object.hasOwn(scenes, entryScene)) report(['entryScene'], '入口场景不存在')
    for (const name of Object.keys(models)) if (primitives[name]) report(['models', name], '模型与图元重名')
    for (const [name, s] of Object.entries(scenes)) {
      const nodes = new Map(s.objects.map((o) => [o.id, o]))
      s.objects.forEach(({ model, id, parent }, i) => {
        const seen = new Set([id])
        while (parent) {
          if (seen.has(parent) || !nodes.get(parent)?.group) {
            report(['scenes', name, 'objects', i, 'parent'], '父分组不存在或形成循环')
            break
          }
          seen.add(parent)
          parent = nodes.get(parent).parent
        }
        if (model && !Object.hasOwn(models, model))
          report(['scenes', name, 'objects', i, 'model'], '模型不存在')
      })
    }
  })
  .describe('游戏配置，模型由一层图元组成。场景可引用模型或直接使用图元。')
export const game = gameSchema.parse(seed)
