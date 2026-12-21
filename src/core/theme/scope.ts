/**
 * @file 可选主题作用域的注入约定。
 * @author SGJ
 */
import type { PreferenceOverrides } from './preferences'
import type { ThemeTokens } from './types'
import type { ComputedRef, InjectionKey } from 'vue'

/** 提供当前主题令牌，独立组件无需直接依赖 Pinia。 */
export const themeTokensKey: InjectionKey<ComputedRef<ThemeTokens>> = Symbol('theme-tokens')

/** 由应用提供，作用域退出时调用返回的清理函数。 */
export const themeScopeKey: InjectionKey<
  (name: string, defaults: PreferenceOverrides) => () => void
> = Symbol('theme-scope')

/** 沙盒等宿主可禁用当前应用的主题存储，缺省沿用项目设置。 */
export const themePersistenceKey: InjectionKey<boolean> = Symbol('theme-persistence')
