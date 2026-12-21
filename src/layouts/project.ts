/**
 * @file 项目布局入口的类型约束与分模式配置解析。独立组件无需导入项目配置。
 * @author SGJ
 */
import { mergeLayoutConfig } from './config'

import type { Preferences } from './preferences/access'
import type { StyleFields, StylePreset } from './styles/model'
import type { Brand, ItemStyle, LayoutConfig, LayoutMode, Navigation, Region } from './types'
import type { PreferenceOverrides } from '@/core/theme/preferences'

/** 仅列出各普通布局实际渲染的外观区域，明暗覆盖沿用相同范围。 */
type Surface<M> = M extends 'screen'
  ? Pick<StyleFields, 'layout' | 'content' | 'transition'>
  : Omit<
      StyleFields,
      M extends 'horizontal' ? 'sidebar' | 'sideMenu' : M extends 'sidebar' ? 'topMenu' : never
    >
type Appearance<M> = Surface<M> & {
  /** 先套用外观预设，再叠加局部差异。 */
  preset?: StylePreset
  /** 浅色主题覆盖。 */
  light?: Surface<M>
  /** 深色主题覆盖。 */
  dark?: Surface<M>
}
/** 普通布局的颜色、字体和图层归到 appearance，避免在结构中重复提供。 */
type Bar = Pick<Region, 'enabled' | 'height'>
type Content = Pick<NonNullable<LayoutConfig['content']>, 'padding' | 'keepAlive' | 'maxCache'>
type MenuSize = Pick<
  ItemStyle,
  | 'height'
  | 'width'
  | 'align'
  | 'shape'
  | 'clipPath'
  | 'paddingLeft'
  | 'paddingRight'
  | 'paddingTop'
  | 'paddingBottom'
  | 'contentGap'
  | 'showIcon'
  | 'iconSize'
>
type Standard<M> = {
  /** 标题位置随通栏和侧栏状态调整。 */
  brand?: Omit<Brand, 'background'>
  /** 顶栏高度及显示状态。 */
  header?: M extends 'horizontal'
    ? Bar
    : Bar & Pick<NonNullable<LayoutConfig['header']>, 'placement'>
  /** 菜单尺寸、按层级和按菜单键的覆盖。 */
  menu?: Omit<NonNullable<LayoutConfig['menu']>, 'item'> & {
    item?: M extends 'sidebar' ? Omit<MenuSize, 'width'> : MenuSize
  }
  /** 页面标签。 */
  tabbar?: Bar
  /** 页脚显示与高度。 */
  footer?: Bar
} & (M extends 'horizontal'
  ? { navigation?: Omit<Navigation, 'gap'> }
  : { sidebar?: Omit<NonNullable<LayoutConfig['sidebar']>, 'background' | 'height'> }) &
  (M extends 'sidebar' ? { breadcrumb?: Pick<Region, 'enabled'> } : object)

/** false 明确跟随全局，缺省沿用布局预设。 */
export type LayoutTheme = PreferenceOverrides | false
/** 每种布局只接受自己的结构和外观参数。 */
export type ModeSettings<M extends LayoutMode> = { theme?: LayoutTheme } & (M extends 'industrial'
  ? Omit<LayoutConfig, 'mode' | 'appearance' | 'sidebar' | 'breadcrumb' | 'header'> & {
      header?: Region
    }
  : { appearance?: Appearance<M>; content?: Content } & (M extends 'screen' ? object : Standard<M>))

/** 用户项目唯一需要维护的布局配置。 */
export interface LayoutProject {
  /** 首次进入的布局，默认侧边导航。 */
  mode?: LayoutMode
  /** 跨模式共享的数据。 */
  common?: {
    /** 统一系统名称和标志。 */
    brand?: Pick<Brand, 'title' | 'logo' | 'enabled'>
    /** 各模式共用的留白和缓存策略。 */
    content?: Content
    /** 跨模式主题，模式内配置优先。 */
    theme?: LayoutTheme
  }
  /** 切换时只读取对应分支。 */
  modes?: { [M in LayoutMode]?: ModeSettings<M> }
  /** 交付权限，默认关闭。 */
  preferences?: Preferences
}

/** 提供嵌套配置的类型提示，不产生副作用。 */
export function defineLayout(project: LayoutProject): LayoutProject {
  return project
}

/** 提取结构配置，避免将主题和授权数据带入用户草稿。 */
export function modeConfig(project: LayoutProject, mode = project.mode ?? 'sidebar'): LayoutConfig {
  const { brand, content } = project.common ?? {}
  const local: LayoutConfig & { theme?: LayoutTheme } = { ...project.modes?.[mode] }
  delete local.theme
  return mergeLayoutConfig(
    brand && mode !== 'screen' ? { brand } : {},
    content ? { content } : {},
    local,
    { mode },
  )
}

/** 工业默认深色，其余布局由宿主主题控制。 */
export function modeTheme(mode: LayoutMode, project?: LayoutProject): LayoutTheme {
  return (
    project?.modes?.[mode]?.theme ??
    project?.common?.theme ??
    (mode === 'industrial' ? { preset: 'industrial', mode: 'dark' } : false)
  )
}
