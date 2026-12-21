/**
 * @file 布局组件和配置类型的公共入口。
 * @author SGJ
 */
export { default as BasicLayout } from './BasicLayout.vue'
export { mergeLayoutConfig } from './config'
export { default as Layout } from './Layout.vue'
export { default as LayoutBackground } from './LayoutBackground.vue'
export { default as LayoutBrand } from './LayoutBrand.vue'
export { default as LayoutMenu } from './LayoutMenu.vue'
export { default as LayoutNavigation } from './LayoutNavigation.vue'
export type { PreferenceKey, PreferenceOptions, Preferences } from './preferences/access'
export type { LayoutProject, LayoutTheme, ModeSettings } from './project'
export { defineLayout, modeConfig, modeTheme } from './project'
export { default as RouterLayout } from './RouterLayout.vue'
export { routeMenus } from './routes'
export type { LayoutStyle, ProjectStyle, StylePreset } from './styles/model'
export { defineLayoutStyle } from './styles/model'
export type * from './types'
