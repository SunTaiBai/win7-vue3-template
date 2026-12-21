/**
 * @file 定义主题偏好、皮肤、组件样式与解析结果的类型。
 * @author SGJ
 */
import type { presets } from '../../config/themes'
import type { tokensFor } from './tokens/semantic'
import type { Nullable } from '#/common'

/** 仅保存用户修改的变量，浅深模式独立。路径例如 Button.colorPrimary。 */
export type ThemeEdits = Partial<Record<'light' | 'dark', Record<string, string>>>

/** 允许用户在设置面板调整的偏好。持久化格式由 storage.ts 维护。 */
export interface ThemePreferences {
  /** 偏好数据结构版本号。 */
  version: 1
  /** 按浅色和深色分别记录的用户变量覆盖。 */
  edits?: ThemeEdits
  /** 外观模式：浅色、深色或跟随系统。 */
  mode: 'light' | 'dark' | 'system'
  /** 当前选中的皮肤预设键名。 */
  preset: keyof typeof presets
  /** 自定义主色（#RRGGBB），为 null 时使用皮肤默认主色。 */
  primaryColor: Nullable<string>
  /** 全局控件圆角，单位 px（0–18）。 */
  radius: number
  /** 全局基础字号，单位 px（12–20）。 */
  fontSize: number
  /** 控件密度档位。 */
  density: 'compact' | 'medium' | 'loose'
  /** 面板中可单独覆盖的组件级偏好。 */
  components?: {
    /** 自定义表格表头背景色（#RRGGBB）。 */
    tableHeader?: string
    /** 自定义按钮圆角，单位 px（0–18）。 */
    buttonRadius?: number
  }
}

/** 支持独立配置背景样式的按钮类型列表。 */
export const buttonTypes = [
  'default',
  'primary',
  'info',
  'success',
  'warning',
  'error',
  'tertiary',
] as const
/** 按钮类型联合类型。 */
export type ButtonType = (typeof buttonTypes)[number]

/** 按钮在不同交互状态下的背景配置。 */
export interface ButtonBackground {
  /** 常态和聚焦背景。可填纯色或线性渐变，省略时跟随对应的主题色。 */
  background?: string
  /** 悬停背景。省略时由常态背景推导。 */
  hoverBackground?: string
  /** 按下背景。省略时由常态背景推导。 */
  pressedBackground?: string
}

/** 只写需要单独调整的组件。圆角填 0–18 的整数，颜色填 #RRGGBB。 */
export interface ComponentStyles {
  /** 按 NButton 的 type 分别设置。旧版平铺背景字段仅用于 primary。 */
  button?: ButtonBackground &
    Partial<Record<ButtonType, ButtonBackground>> & {
      /** 按钮圆角，省略时跟随全局圆角。 */
      radius?: number
    }
  /** 输入框组件样式覆盖。 */
  input?: {
    /** 输入框圆角。 */
    radius?: number
    /** 键盘或鼠标聚焦时的边框颜色。 */
    focusBorder?: string
  }
  /** 下拉选择框组件样式覆盖。 */
  select?: {
    /** 下拉触发器圆角。 */
    radius?: number
    /** 已选项背景。支持纯色或 linear-gradient(角度, 颜色, 颜色)。 */
    selectedBackground?: string
    /** 鼠标悬浮、方向键高亮时的背景，格式同上。 */
    pendingBackground?: string
  }
  /** 数据表格组件样式覆盖。 */
  dataTable?: {
    /** 普通页、弹窗和浮层共用的表头背景，文字颜色自动计算。 */
    headerBackground?: string
    /** 鼠标悬浮行。 */
    rowHover?: string
    /** 选中行，优先于悬浮和斑马纹。 */
    rowSelected?: string
    /** 开启 striped 后的隔行背景。 */
    rowStriped?: string
  }
  /** 弹窗容器样式覆盖。 */
  modal?: {
    /** 弹窗容器背景。 */
    background?: string
  }
  /** 菜单组件样式覆盖。 */
  menu?: {
    /** 菜单当前项背景。 */
    activeBackground?: string
  }
}

/** 明暗模式下的语义化颜色与组件差异配置。 */
export interface ModeStyles {
  /** 页面整体底色，首次绘制也使用该值。 */
  background?: string
  /** 卡片、输入框等容器底色。 */
  surface?: string
  /** 下拉菜单、弹窗等浮层底色。 */
  elevated?: string
  /** 正文颜色。 */
  text?: string
  /** 辅助说明文字。 */
  secondary?: string
  /** 禁用文字。 */
  disabled?: string
  /** 通用边框。 */
  border?: string
  /** 内容分隔线。 */
  divider?: string
  /** 通用悬浮背景。 */
  hover?: string
  /** 通用选中背景，省略时从主色推导。 */
  selected?: string
  /** 成功反馈色。 */
  success?: string
  /** 警告反馈色。 */
  warning?: string
  /** 错误反馈色。 */
  error?: string
  /** 信息反馈色。 */
  info?: string
  /** 仅在当前明暗模式使用的组件差异。 */
  components?: ComponentStyles
}

/** 主题样式配置，包含明暗模式差异与共享组件样式。 */
export interface ThemeStyles {
  /** 浅色下的差异。 */
  light?: ModeStyles
  /** 深色下的差异。 */
  dark?: ModeStyles
  /** 两种模式共享的组件设置。 */
  components?: ComponentStyles
}

/** 皮肤预设定义。 */
export interface ThemePreset extends ThemeStyles {
  /** 在设置面板显示的名称。 */
  name: string
  /** 六位 HEX 主色，同时是 500 色阶。 */
  primary: string
}

/** theme.ts 只管理默认偏好和运行策略。公共样式与皮肤差异共用 ThemeStyles。 */
export interface ThemeConfig {
  /** 注册表中的键，编辑器会列出可选值。 */
  preset: ThemePreferences['preset']
  /** 初始自定义主色。省略或填 null 时使用皮肤原色。 */
  primaryColor?: ThemePreferences['primaryColor']
  /** 首次进入时的外观。 */
  mode: ThemePreferences['mode']
  /** 控件圆角，0–18px。 */
  radius: number
  /** 基础字号，12–20px。 */
  fontSize: number
  /** 默认控件密度。 */
  density: ThemePreferences['density']
  /** 紧凑、标准、宽松三档对应的高度，单位 px。 */
  heights: Record<ThemePreferences['density'], number>
  /** 关闭时仅在内存中保留设置。 */
  persist: boolean
}
/** 完整计算后的主题令牌集合类型。 */
export type ThemeTokens = ReturnType<typeof tokensFor>

/** 解析后的只读主题结果。 */
export interface ResolvedTheme {
  /** 当前是否处于深色模式。 */
  readonly dark: boolean
  /** 解析生成的只读主题令牌集合。 */
  readonly tokens: ThemeTokens
}
