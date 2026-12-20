import type { PreferenceOverrides } from './preferences'
import type { InjectionKey } from 'vue'

/** 由应用提供，作用域退出时调用返回的清理函数。 */
export const themeScopeKey: InjectionKey<
  (name: string, defaults: PreferenceOverrides) => () => void
> = Symbol('theme-scope')
