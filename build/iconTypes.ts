/**
 * @file 从离线索引生成按库划分的纯类型声明，不生成运行时代码。
 * @author SGJ
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { iconSetOf, iconSets } from '../src/components/icons/names'

export function iconDeclarations(names: string[]) {
  const sets = new Map<string, string[]>(Object.keys(iconSets).map((key) => [key, []]))
  for (const name of names) {
    const key = iconSetOf(name)
    if (!key) {
      throw new Error(`无效图标名称 ${name}`)
    }
    sets.get(key)?.push(name)
  }
  const lines = [
    '// 由 npm run icons:types 生成。修改 tools/icons 中的资源后重新生成。',
    'export interface IconNamesBySet {',
  ]
  for (const [prefix, values] of sets) {
    lines.push(`  ${prefix}:${values.length ? '' : ' never'}`)
    for (const name of values.sort()) {
      lines.push(`    | '${name}'`)
    }
  }
  return [...lines, '}', ''].join('\n')
}

export function writeIconTypes(names: string[]) {
  const target = resolve('types/icon-names.generated.d.ts')
  const content = iconDeclarations(names)
  if (!existsSync(target) || readFileSync(target, 'utf8') !== content) {
    writeFileSync(target, content)
  }
}
