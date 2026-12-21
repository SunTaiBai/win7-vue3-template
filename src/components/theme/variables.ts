/**
 * @file 从项目主题与 Naive UI 主题提取可编辑字段。
 * @author SGJ
 */
import { darkTheme, lightTheme } from 'naive-ui'

import { createNaiveTheme } from '@/core/theme/adapters/naive'
import { buttonTypes } from '@/core/theme/types'

import { describe, groups } from './labels'

import type { ThemeTokens } from '@/core/theme/types'

/** 变量编辑器的单个字段。 */
export interface Field {
  /** 保存与恢复覆盖值使用的完整路径。 */
  path: string
  /** 用于筛选的组件或项目分组。 */
  group: string
  /** 组内变量名。 */
  key: string
  /** 字段的中文用途说明。 */
  help: string
  /** 编辑器中展示的当前值。 */
  value: string
  /** 决定采用颜色或文本等编辑控件。 */
  kind: 'color' | 'text' | 'radius' | 'background'
}
/** 读取组件主题时需要的最小结构。 */
type Source = {
  /** 根据公共变量生成组件自身样式。 */
  self?: (common: Record<string, unknown>) => Record<string, string | undefined>
  /** 组件内部依赖的其他组件主题。 */
  peers?: Record<string, Source>
}
/** 展开 Naive UI 公共、组件与内部依赖变量。 */
export function nativeFields(t: ThemeTokens) {
  // 与官方 NThemeEditor 一样，先合并 common，再执行每个组件的 self(common)。
  const theme = t.dark ? darkTheme : lightTheme
  const overrides = createNaiveTheme(t) as Record<string, Record<string, unknown>>
  const common = { ...theme.common, ...overrides.common }
  const result: Field[] = []
  /** 合并组件默认值与覆盖值并追加可编辑字段。 */
  function add(prefix: string, values: Record<string, unknown>, patch?: Record<string, unknown>) {
    const group = prefix
      .split('.peers.')
      .map((n) => `${groups[n] ?? n} ${n}`)
      .join(' / ')
    for (const [key, base] of Object.entries(values)) {
      if (key === 'name' || key === 'peers') continue
      const value = String(t.edits[`${prefix}.${key}`] ?? patch?.[key] ?? base ?? '')
      const color = /color/i.test(key) && !/opacity/i.test(key)
      result.push({
        path: `${prefix}.${key}`,
        group,
        key,
        value,
        kind: color ? 'color' : 'text',
        help: describe(key) ?? key,
      })
    }
  }
  add('common', common)
  const source = theme as unknown as Record<string, Source>
  const inputHosts: string[] = []
  for (const [name, component] of Object.entries(source)) {
    if (name === 'name' || name === 'common') continue
    const patch = overrides[name]
    add(name, component.self?.(common) ?? {}, patch)
    // 内部选择框、下拉菜单没有独立的全局入口；已有局部覆盖的 peers 也要能单独调整。
    const peers = patch?.peers as Record<string, Record<string, unknown>> | undefined
    for (const [peer, def] of Object.entries(component.peers ?? {})) {
      if (peer === 'Input') inputHosts.push(name)
      else if (!source[peer] || peers?.[peer])
        add(`${name}.peers.${peer}`, def.self?.(common) ?? {}, peers?.[peer])
    }
  }
  // 将复合控件的独立配置排在通用 Input 之后，未改动时展示实际继承的值。
  const input = { ...source.Input?.self?.(common), ...overrides.Input }
  for (const name of inputHosts) {
    add(`${name}.peers.Input`, { border: input.border, borderDisabled: input.borderDisabled })
  }
  return result
}

/** 将项目语义颜色与组件样式映射为编辑项。 */
export function projectFields(t: ThemeTokens) {
  const fields: Field[] = []
  const c = t.colors,
    b = t.components
  /** 将项目变量及说明追加到字段列表。 */
  function add(
    group: string,
    path: string,
    help: string,
    value: string | number,
    kind: Field['kind'] = 'color',
  ) {
    fields.push({
      group,
      path: `project.${path}`,
      key: path.replace('components.', ''),
      help,
      value: String(value),
      kind,
    })
  }
  const palette = {
    background: '页面背景，首屏同步生效',
    surface: '卡片和输入框底色',
    elevated: '下拉菜单及浮层底色',
    text: '正文颜色',
    secondary: '说明和辅助文字颜色',
    disabled: '禁用文字颜色',
    border: '普通边框颜色',
    divider: '分割线颜色',
    hover: '悬停背景',
    selected: '选中背景',
    success: '成功状态色',
    warning: '警告状态色',
    error: '错误状态色',
    info: '信息状态色',
  }
  for (const k of Object.keys(palette) as (keyof typeof palette)[])
    add(
      '页面与语义色',
      k,
      palette[k],
      c[k === 'text' ? 'foreground' : k === 'border' ? 'default' : k],
    )
  add('实心按钮', 'components.button.radius', '所有按钮的圆角，单位 px', b.buttonRadius, 'radius')
  const labels = {
    default: '默认',
    primary: '主要',
    info: '信息',
    success: '成功',
    warning: '警告',
    error: '错误',
    tertiary: '次要',
  }
  for (const type of buttonTypes) {
    const states = b.buttons[type]
    for (const [state, key, label] of [
      ['normal', 'background', '常态和聚焦'],
      ['hover', 'hoverBackground', '悬停'],
      ['pressed', 'pressedBackground', '按下'],
    ] as const) {
      const bg = states[state]
      add(
        '实心按钮',
        `components.button.${type}.${key}`,
        `${labels[type]}按钮 · ${label}背景`,
        bg.image === 'none' ? bg.color : bg.image,
        'background',
      )
    }
  }
  add('选择器', 'components.select.radius', '选择框圆角，单位 px', b.selectRadius, 'radius')
  add(
    '选择器',
    'components.select.selectedBackground',
    '已选项背景，优先于高亮',
    b.selectGradient === 'none' ? b.selectActiveColor : b.selectGradient,
    'background',
  )
  add(
    '选择器',
    'components.select.pendingBackground',
    '鼠标悬停或键盘高亮背景',
    b.pendingGradient === 'none' ? b.selectPendingColor : b.pendingGradient,
    'background',
  )
  add('输入框', 'components.input.radius', '输入框圆角，单位 px', b.inputRadius, 'radius')
  add('输入框', 'components.input.focusBorder', '输入框聚焦边框色', b.inputFocus)
  add('表格', 'components.dataTable.headerBackground', '表头背景，自动计算文字色', b.header)
  add('表格', 'components.dataTable.rowStriped', '斑马纹隔行背景', b.stripe)
  add('表格', 'components.dataTable.rowHover', '鼠标悬停行背景', b.rowHover)
  add('表格', 'components.dataTable.rowSelected', '勾选行背景，优先于悬停行', b.rowSelected)
  add('弹窗与菜单', 'components.modal.background', '弹窗和弹窗内表格背景', b.modal)
  add('弹窗与菜单', 'components.menu.activeBackground', '当前菜单项背景', b.menuActive)
  return fields
}
