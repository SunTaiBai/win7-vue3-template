/**
 * @file 从最终 JS 的字面量收集生产图标，再核对实际资源与索引。
 * @author SGJ
 */
import { walk } from 'vue/compiler-sfc'

import { parseAst } from 'vite'

import { iconFile, iconSetOf, iconSets } from '../src/components/icons/names'

import type { Node } from 'estree'

const candidate = new RegExp(`['"\x60](?:${Object.keys(iconSets).join('|')}):[a-z0-9-]+`)

/** 不将注释、代码示例中的嵌套引号或模板字符串的静态片段作为引用。 */
export function productionNames(code: string, names: Set<string>) {
  if (!candidate.test(code)) {
    return
  }
  walk(parseAst(code), {
    enter(item: Node, owner: Node | null) {
      if (owner?.type === 'BinaryExpression' && owner.operator === '+') {
        return
      }
      const value =
        item.type === 'Literal'
          ? item.value
          : item.type === 'TemplateLiteral' && !item.expressions.length
            ? item.quasis[0]?.value.cooked
            : null
      if (typeof value === 'string' && iconSetOf(value)) {
        names.add(value)
      }
    },
  })
}

export function checkOutput(expected: string[], files: Map<string, string | Uint8Array>) {
  const index = files.get('icon-library/index.json')
  const wanted = new Set(expected.map((name) => `icon-library/${iconFile(name)}`))
  const sizes: Record<string, number> = {}
  for (const [path, source] of files) {
    if (
      /\.json\.gz$/.test(path) &&
      (path.includes('icon') || Object.keys(iconSets).some((prefix) => path.includes(`${prefix}-`)))
    ) {
      throw new Error(`生产包混入图库压缩文件 ${path}`)
    }
    if (!path.startsWith('icon-library/') || !path.endsWith('.svg')) {
      continue
    }
    if (!wanted.delete(path)) {
      throw new Error(`生产包存在未引用图标 ${path}`)
    }
    const name = path.slice('icon-library/'.length, -4).replace('/', ':')
    sizes[name] = Buffer.byteLength(source)
  }
  if (wanted.size) {
    throw new Error(`生产包缺少图标 ${[...wanted].join(', ')}`)
  }
  const expectedIndex = expected.length ? JSON.stringify([...expected].sort()) : undefined
  if ((index === undefined ? undefined : Buffer.from(index).toString()) !== expectedIndex) {
    throw new Error('生产图标索引与引用清单不一致')
  }
  return sizes
}
