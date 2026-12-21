/**
 * @file 可选主题作用域的注入约定。
 * @author SGJ
 */
import type { PreferenceOverrides } from './preferences'
import type { ComputedRef, InjectionKey } from 'vue'

/** 提供解析后的明暗状态，使用方无需直接依赖 Pinia。 */
export const themeDarkKey: InjectionKey<ComputedRef<boolean>> = Symbol('theme-dark')

/** 由应用提供，作用域退出时调用返回的清理函数。 */
export const themeScopeKey: InjectionKey<
  (name: string, defaults: PreferenceOverrides) => () => void
> = Symbol('theme-scope')
