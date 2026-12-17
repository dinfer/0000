import { shop, wall, walker, pine, stall, swallows } from '../generators/street.js'
import * as z from 'zod'
import { generate } from '../generators/geometry.js'
import { tree, grass } from '../generators/vegetation.js'
import { roofs } from '../generators/roof.js'
import { foundation, walls } from '../generators/walls.js'
import { frame, lantern } from '../generators/house.js'
import { openings } from '../generators/openings.js'

export function slider(title, description, value, min, max, step = 0.01, unit = '') {
  let field = z.number().min(min).max(max)
  if (Number.isInteger(step)) field = field.int().multipleOf(step)
  return field.default(value).meta({ title, description, step, unit })
}

export function controls(shape) {
  return Object.entries(shape).map(([key, field]) => {
    const { title, step } = field.meta()
    const { minValue, maxValue } = field.unwrap()
    return [key, title, minValue, maxValue, step]
  })
}

export const primitives = Object.create(null)
export function registerPrimitive({ type, name, category, schema, generate }) {
  if (
    !/^[a-z][a-zA-Z0-9]*$/.test(type) ||
    primitives[type] ||
    !name ||
    !category ||
    !(schema instanceof z.ZodObject) ||
    typeof generate !== 'function'
  )
    throw new Error('无效或重复的图元 ' + type)
  const defaults = schema.parse({})
  if (!schema.safeParse(defaults).success) throw new Error('图元默认值越界 ' + type)
  primitives[type] = { type, name, category, schema, generate, defaults }
}

const lift = slider('起翘', '屋檐两端抬高量', 0.51, 0, 0.96, 0.01, 'm')
const pitch = slider('屋高', '屋脊相对檐口高度', 1.57, 0.85, 2.35, 0.01, 'm')
const tiles = slider('瓦垄', '屋面瓦垄数量，取偶数', 40, 20, 64, 2)
function add(type, name, handler, shape = {}, category = '建筑') {
  registerPrimitive({
    type,
    name,
    category,
    schema: z.strictObject(shape).describe(name + '图元参数'),
    generate: (params, lod = 0) => generate(handler, params, lod),
  })
}
add('bareTree', '枯树', tree, { depth: slider('枝级', '主枝最大递归深度', 7, 2, 9, 1) }, '植被')
add('tuft', '草丛', grass, { height: slider('草高', '草丛基准高度', 0.5, 0.1, 2, 0.01, 'm') }, '植被')
add('roof', '屋顶', roofs, { lift, pitch, tiles })
add('walls', '墙体', walls, { lift, pitch })
add('foundation', '地基', foundation)
add('frame', '木构', frame)
add('openings', '门窗', openings)
add('window', '单窗', (use, params, lod) => openings(use, { part: 'window' }, lod))
add('lantern', '灯笼', lantern)
add('shopfront', '铺面', shop)
add('gardenWall', '院墙', wall)
add(
  'walker',
  '执伞行人',
  walker,
  { canopyColor: slider('伞色', '0 墨色，1 朱红，2 月白', 0, 0, 2, 1) },
  '街景',
)
add('pine', '山松', pine, { spread: slider('冠幅', '枝条伸展倍率', 1, 0.6, 1.45) }, '植被')
add('stall', '果摊', stall, {}, '街景')
add('swallows', '归燕', swallows, {}, '街景')
Object.freeze(primitives)
