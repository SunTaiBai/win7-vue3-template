/**
 * @file 抽屉和文档共用的项目快照与可直接替换的配置文件。
 * @author SGJ
 */
import { resolveLayout } from '../../config/modes'
import { modeConfig, modeTheme } from '../../project'

import type { LayoutProject } from '../../project'
import type { LayoutConfig, LayoutMode } from '../../types'
import type { Draft } from '../access'

/** 比较可序列化的配置。数组作为完整图层处理，零值、false、空数组都能覆盖预设。 */
function difference(source: object, original: object) {
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(source)) {
    const base = (original as Record<string, unknown>)[key]
    if (value === undefined || JSON.stringify(value) === JSON.stringify(base)) continue
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const child = difference(
        value,
        base && typeof base === 'object' && !Array.isArray(base) ? base : {},
      )
      if (Object.keys(child).length) result[key] = child
    } else result[key] = value
  }
  return result
}

/** 过滤内部解析产生的占位字段，保证完整快照也能通过模式类型检查。 */
function branch(config: LayoutConfig, mode: LayoutMode) {
  if (mode === 'screen') return { content: config.content, appearance: config.appearance }
  const result = { ...config }
  delete result.mode
  if (mode !== 'sidebar' && mode !== 'mixed') delete result.sidebar
  if (mode !== 'sidebar') delete result.breadcrumb
  if (mode === 'industrial') delete result.appearance
  return result
}

/** 把各模式编辑结果折回项目。设计器临时权限和会话数据不属于项目配置。 */
export function snapshot(
  project: LayoutProject,
  draft?: Draft,
  full = false,
  currentOnly = false,
): LayoutProject {
  const mode = draft?.mode ?? project.mode ?? 'sidebar'
  const output: LayoutProject = { mode }
  if (project.common) output.common = project.common
  const entries: Partial<Record<LayoutMode, object>> = {}
  const keys = new Set<LayoutMode>([mode])
  if (!currentOnly) {
    for (const key of Object.keys({ ...project.modes, ...draft?.configs }))
      keys.add(key as LayoutMode)
  }
  for (const key of keys) {
    const original = project.modes?.[key]
    const baseline = resolveLayout(modeConfig({ common: project.common }, key))
    const edited = draft?.configs[key]
    const config = edited ?? resolveLayout(modeConfig(project, key))
    // 通栏时标题默认移到顶栏，此时“保留在侧栏”即使等于非通栏默认值也必须导出。
    if ((key === 'mixed' || key === 'sidebar') && config.header?.placement === 'full') {
      baseline.brand = { ...baseline.brand, position: 'start' }
    }
    const theme = full ? modeTheme(key, project) : original?.theme
    const local = full
      ? branch(config, key)
      : difference(branch(config, key), branch(baseline, key))
    if (theme !== undefined) Object.assign(local, { theme })
    if (Object.keys(local).length) entries[key] = local
  }
  if (Object.keys(entries).length) output.modes = entries
  output.preferences = project.preferences ?? false
  return output
}

/** TypeScript 只用于交付，导入一律使用纯 JSON。 */
export function layoutFile(project: LayoutProject) {
  const { preferences = false, ...layout } = project
  const body = JSON.stringify(layout, null, 2).slice(1, -1).trimEnd()
  return `/**
 * @file 项目布局配置，由布局设计器生成。
 * @author SGJ
 */
import { defineLayout } from '@/layouts/project'

import type { Preferences } from '@/layouts/preferences/access'

/** 交付权限。设为 false 时静态移除偏好面板。 */
export const preferences: Preferences = ${JSON.stringify(preferences, null, 2)}

export default defineLayout({${body}${body ? ',' : ''}
  preferences,
})
`
}

/** 统一下载文件名，延后释放刚创建的本地地址。 */
export function downloadFile(name: string, source: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([source], { type: 'text/plain;charset=utf-8' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
