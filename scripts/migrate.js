import { readFileSync } from 'node:fs'
import { migrateV1, toGame } from '../src/sceneData.js'
const legacy = JSON.parse(readFileSync(process.argv[2], 'utf8'))
console.log(JSON.stringify(toGame(migrateV1(legacy)), null, 2))
