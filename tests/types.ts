/**
 * @file 验证公共类型及声明约束。
 * @author SGJ
 */
import type { Nullable, Recordable } from '#/common'
import type { ThemeTokens } from '~/src/core/theme'
import type { RouteMeta } from 'vue-router'
/** 验证合法的路由标题声明。 */
export const meta: RouteMeta = { title: 'preview' }
/** 验证类型别名可组合为允许空值的令牌映射。 */
export const item: Recordable<Nullable<ThemeTokens>> = { sample: null }
// @ts-expect-error 路由标题必须是字符串
export const bad: RouteMeta = { title: 0 }
// @ts-expect-error 全局版本号必须是字符串
export const version: number = __APP_VERSION__
