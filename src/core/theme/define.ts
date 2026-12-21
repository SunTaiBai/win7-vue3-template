/**
 * @file 校验主题配置和皮肤定义并生成默认偏好。
 * @author SGJ
 */
import { solid } from './algorithms/color'
import { buttonTypes } from './types'

import type {
  ComponentStyles,
  ThemeConfig,
  ThemePreferences,
  ThemePreset,
  ThemeStyles,
} from './types'

/** 面板、用户输入校验和配置文件共用的尺寸范围限制。 */
export const limits = {
  /** 控件圆角允许范围（px）。 */
  radius: { min: 0, max: 18 },
  /** 基础字号允许范围（px）。 */
  fontSize: { min: 12, max: 20 },
} as const

/** 抛出带配置路径的统一类型错误。 */
function invalid(path: string, expected: string): never {
  throw new TypeError(`[主题配置] ${path} 应为${expected}`)
}

/** 校验数值是否为指定闭区间内的整数（单位 px）。 */
function checkSize(
  path: string,
  value: unknown,
  {
    min,
    max,
  }: {
    /** 允许的最小值，含边界。 */
    min: number
    /** 允许的最大值，含边界。 */
    max: number
  },
) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    invalid(path, `${min}–${max} 之间的整数（单位 px）`)
  }
}

// 仅允许纯色和由六位 HEX 色标构成的线性渐变，避免把任意 CSS 写入变量。
export const gradient =
  /^linear-gradient\(\s*(?:-?\d+(?:\.\d+)?deg\s*,\s*)?#[\da-f]{6}(?:\s*,\s*#[\da-f]{6})+\s*\)$/i

/** 校验背景值是否为六位 HEX 纯色或受限格式的线性渐变。 */
function checkBackground(key: string, value: unknown) {
  if (!solid(value) && !(typeof value === 'string' && gradient.test(value))) {
    invalid(key, ' #RRGGBB 或 linear-gradient(120deg, #RRGGBB, #RRGGBB)')
  }
}

/** 按钮各交互状态允许配置的背景字段。 */
const backgroundFields = ['background', 'hoverBackground', 'pressedBackground']

/** 校验组件级样式覆盖对象的各个字段。 */
function checkComponents(path: string, styles?: ComponentStyles) {
  if (!styles) {
    return
  }
  for (const [component, fields] of Object.entries(styles)) {
    for (const [field, value] of Object.entries(fields)) {
      const key = `${path}.${component}.${field}`
      if (field === 'radius') {
        checkSize(key, value, limits.radius)
      } else if (component === 'button' && !backgroundFields.includes(field)) {
        if (
          !buttonTypes.some((type) => type === field) ||
          !value ||
          typeof value !== 'object' ||
          Array.isArray(value)
        ) {
          invalid(key, '按钮类型对应的背景配置对象')
        }
        for (const [state, bg] of Object.entries(value)) {
          if (!backgroundFields.includes(state))
            invalid(`${key}.${state}`, backgroundFields.join('、'))
          checkBackground(`${key}.${state}`, bg)
        }
      } else if (
        component === 'button' ||
        (component === 'select' &&
          (field === 'selectedBackground' || field === 'pendingBackground'))
      ) {
        checkBackground(key, value)
      } else if (!solid(value)) {
        invalid(key, ' #RRGGBB')
      }
    }
  }
}

/** 校验主题样式对象中的公共组件样式与明暗模式差异。 */
function checkStyles(path: string, styles: ThemeStyles) {
  checkComponents(`${path}.components`, styles.components)
  for (const mode of ['light', 'dark'] as const) {
    const scheme = styles[mode]
    if (!scheme) {
      continue
    }
    for (const [key, value] of Object.entries(scheme)) {
      if (key !== 'components' && !solid(value)) {
        invalid(`${path}.${mode}.${key}`, ' #RRGGBB')
      }
    }
    checkComponents(`${path}.${mode}.components`, scheme.components)
  }
}

/** common.ts 仅定义样式，不需要名称和主色，也不参与皮肤注册。 */
export function defineCommonTheme(styles: ThemeStyles): Readonly<ThemeStyles> {
  for (const key of Object.keys(styles)) {
    if (!['components', 'light', 'dark'].includes(key)) {
      throw new TypeError(`[主题配置] common.${key} 不支持，公共样式只接受 components、light、dark`)
    }
  }
  checkStyles('common', styles)
  return Object.freeze(styles)
}

/** 皮肤文件使用。保留 label 供已有菜单和业务代码读取。 */
export function defineTheme(theme: ThemePreset) {
  if (typeof theme.name !== 'string' || !theme.name.trim()) {
    invalid('name', '非空的皮肤名称')
  }
  const path = `皮肤「${theme.name}」`
  if (!solid(theme.primary)) {
    invalid(`${path}.primary`, ' #RRGGBB')
  }
  checkStyles(path, theme)
  return Object.freeze({ ...theme, label: theme.name })
}

/** 代码中的配置错误要明确报出路径，浏览器中的无效偏好另行容错。 */
export function defineThemeConfig(config: ThemeConfig): Readonly<ThemeConfig> {
  if (
    config.primaryColor !== undefined &&
    config.primaryColor !== null &&
    !solid(config.primaryColor)
  ) {
    invalid('theme.primaryColor', ' #RRGGBB 或 null')
  }
  if (!['system', 'light', 'dark'].includes(config.mode)) {
    invalid('theme.mode', ' system、light 或 dark')
  }
  if (!['compact', 'medium', 'loose'].includes(config.density)) {
    invalid('theme.density', ' compact、medium 或 loose')
  }
  if (typeof config.persist !== 'boolean') {
    invalid('theme.persist', ' true 或 false')
  }
  checkSize('theme.radius', config.radius, limits.radius)
  checkSize('theme.fontSize', config.fontSize, limits.fontSize)
  for (const density of ['compact', 'medium', 'loose'] as const) {
    // 表格上下内边距由高度减去 20px 的内容区域计算。
    const height = config.heights?.[density]
    if (!Number.isInteger(height) || height < 20) {
      invalid(`theme.heights.${density}`, '至少 20 的整数')
    }
  }
  for (const key of ['components', 'light', 'dark']) {
    if (key in config) {
      throw new TypeError(`[主题配置] 请将 theme.${key} 移至 src/config/themes/common.ts`)
    }
  }
  return Object.freeze(config)
}

/** 项目配置与用户偏好分离，禁止把皮肤定义或存储策略写入浏览器。 */
export function defaultPreferences(
  config: ThemeConfig,
  registry: Record<string, unknown>,
): Readonly<ThemePreferences> {
  const { preset, mode, radius, fontSize, density } = config
  if (!Object.prototype.hasOwnProperty.call(registry, preset)) {
    invalid('theme.preset', `已注册的皮肤键（${Object.keys(registry).join('、')}）`)
  }
  const primaryColor = config.primaryColor?.toUpperCase() ?? null
  return Object.freeze({ version: 1, preset, mode, primaryColor, radius, fontSize, density })
}
