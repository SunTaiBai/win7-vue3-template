import type { Nullable, Recordable } from '#/common'
import type { ThemeTokens } from '~/src/core/theme'
import type { RouteMeta } from 'vue-router'
export const meta: RouteMeta = { title: 'preview' }
export const item: Recordable<Nullable<ThemeTokens>> = { sample: null }
// @ts-expect-error 路由标题必须是字符串
export const bad: RouteMeta = { title: 0 }
// @ts-expect-error 全局版本号必须是字符串
export const version: number = __APP_VERSION__
