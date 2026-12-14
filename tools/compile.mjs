import { stripTypeScriptTypes } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'

const [, , input, output] = process.argv
const code = stripTypeScriptTypes(readFileSync(input, 'utf8'), { mode: 'transform' })
writeFileSync(output, code.replace(/[ \t]+$/gm, ''))
