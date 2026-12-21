/**
 * @file 核心组件、主题和工具的公共导出。
 * @author SGJ
 */
// 业务页面统一从 @/core 导入。框架内部和首屏配置直接引用具体文件，避免循环依赖。
export { default as BaseIcon } from './components/BaseIcon.vue'
export { default as ModeSwitch } from './components/ModeSwitch.vue'
export { useTableTheme } from './composables/useTableTheme'
export { useTheme } from './composables/useTheme'
export { presets } from './theme'
export { chartColors } from './theme/adapters/chart'
export { limits } from './theme/define'
export { formatThemeDefaults } from './theme/formatDefaults'
export type { ButtonType, ThemePreferences, ThemeTokens } from './theme/types'
export { buttonTypes } from './theme/types'
export { cn } from './utils/cn'
