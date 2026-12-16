import * as z from 'zod'
import { mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { gameSchema } from '../src/config/game.js'
import { primitives } from '../src/config/primitives.js'

const check = process.argv.includes('--check')
if (!check) mkdirSync('schemas/primitives', { recursive: true })
function emit(file, schema) {
  const content = JSON.stringify(z.toJSONSchema(schema, { io: 'input', reused: 'ref' }), null, 2) + '\n'
  if (!check) writeFileSync(file, content)
  else if (readFileSync(file, 'utf8') !== content) throw new Error(file + ' 过期，请执行 npm run schema')
}
emit('schemas/game.schema.json', gameSchema)
for (const def of Object.values(primitives))
  emit('schemas/primitives/' + def.type + '.schema.json', def.schema)
for (const file of readdirSync('schemas/primitives')) {
  if (file.endsWith('.schema.json') && !primitives[file.slice(0, -12)])
    throw new Error('请移除过期的 ' + file)
}
