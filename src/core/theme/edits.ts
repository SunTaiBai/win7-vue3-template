/**
 * @file 校验高级变量并合并项目与用户的明暗模式设置。
 * @author SGJ
 */
import { TinyColor } from '@ctrl/tinycolor'

import variables from '../../config/themes/variables.json'
import { solid } from './algorithms/color'
import { gradient, limits } from './define'
import { buttonTypes } from './types'

import type { ModeStyles, ThemeEdits } from './types'

/** 可编辑的项目颜色字段。 */
const projectColors = new Set([
  'background',
  'surface',
  'elevated',
  'text',
  'secondary',
  'disabled',
  'border',
  'divider',
  'hover',
  'selected',
  'success',
  'warning',
  'error',
  'info',
  'components.input.focusBorder',
  'components.modal.background',
  'components.menu.activeBackground',
  'components.dataTable.headerBackground',
  'components.dataTable.rowStriped',
  'components.dataTable.rowHover',
  'components.dataTable.rowSelected',
])
/** 可使用背景值的样式字段。 */
const backgrounds = new Set([
  'components.select.selectedBackground',
  'components.select.pendingBackground',
  ...buttonTypes.flatMap((type) =>
    ['background', 'hoverBackground', 'pressedBackground'].map(
      (key) => `components.button.${type}.${key}`,
    ),
  ),
])

// 项目变量和 Naive UI 变量使用两条不同的渲染路径。首屏只需要项目颜色。
export function validEdit(path: string, value: string) {
  if (!value.trim() || value.length > 1024 || /[;{}\\]|url\s*\(|\/\*/i.test(value)) return false
  if (
    !/^(?:[A-Z]\w*|common|project)(?:\.[a-zA-Z]\w*){1,5}$/.test(path) ||
    path
      .split('.')
      .some((part) => ['constructor', 'prototype', 'toString', 'valueOf'].includes(part))
  )
    return false
  if (path.startsWith('project.')) {
    const key = path.slice('project.'.length)
    if (/^components\.(button|input|select)\.radius$/.test(key))
      return /^\d+$/.test(value) && Number(value) <= limits.radius.max
    if (backgrounds.has(key)) return solid(value) || gradient.test(value)
    return projectColors.has(key) && solid(value)
  }
  // Naive UI 会用 common 的颜色计算透明度。浏览器能识别的 var() 等值会让计算抛错。
  if (isCommonColor(path) && !new TinyColor(value).isValid) return false
  return (
    /^(common|[A-Z]\w*)(\.peers\.[A-Z]\w*)?\.[a-zA-Z]\w*$/.test(path) && !path.endsWith('.peers')
  )
}

/** 判断路径是否对应公共颜色变量。 */
function isCommonColor(path: string) {
  return /^common\..*color/i.test(path) && !/opacity/i.test(path)
}

/** 从外部数据筛选有效的明暗模式变量，空结果返回 undefined。 */
export function readEdits(raw: unknown): ThemeEdits | undefined {
  if (!raw || typeof raw !== 'object') return
  const result: ThemeEdits = {}
  for (const mode of ['light', 'dark'] as const) {
    const group = (raw as Record<string, unknown>)[mode]
    if (!group || typeof group !== 'object') continue
    for (const [path, value] of Object.entries(group)) {
      if (typeof value === 'string' && validEdit(path, value)) {
        const edits = (result[mode] ??= {})
        edits[path] = value
      }
    }
  }
  return result.light || result.dark ? result : undefined
}

/** 仅向新建对象写入合法路径，保留同组未编辑的字段。 */
export function applyEdits(target: object, edits: Record<string, string>, project: boolean) {
  for (const [path, value] of Object.entries(edits)) {
    if (path.startsWith('project.') !== project || !validEdit(path, value)) continue
    const parts = path.split('.').slice(project ? 1 : 0)
    const key = parts.pop()
    if (!key) continue
    let node = target as Record<string, unknown>
    for (const part of parts) {
      if (
        !Object.prototype.hasOwnProperty.call(node, part) ||
        typeof node[part] !== 'object' ||
        !node[part]
      )
        node[part] = {}
      node = node[part] as Record<string, unknown>
    }
    if (project && key === 'radius') node[key] = Number(value)
    else if (isCommonColor(path) && !solid(value)) node[key] = new TinyColor(value).toRgbString()
    else node[key] = value
  }
}

/** 将扁平路径还原为项目样式配置。 */
export function projectEdits(edits: Record<string, string>) {
  const result: ModeStyles = {}
  applyEdits(result, edits, true)
  return result
}

// 仓库里的高级配置是打包默认值，浏览器只持久化用户明确改动的字段。
const published = readEdits(variables)
/** 按模式合并已发布配置与个人修改，个人修改优先。 */
export function effectiveEdits(mode: 'light' | 'dark', local?: ThemeEdits) {
  return { ...published?.[mode], ...local?.[mode] }
}
