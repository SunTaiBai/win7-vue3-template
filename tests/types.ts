/**
 * @file 验证公共类型及声明约束。
 * @author SGJ
 */
import type { IconName, IconValue } from '@/components/icons'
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
export const icon: IconName = 'ion:layers-outline'
export const tablerIcon: IconName<'tabler'> = 'tabler:settings'
declare const fromServer: string
export const configured: IconValue = fromServer
export const routeWithIcon: RouteMeta = { title: 'preview', icon: configured }
// @ts-expect-error 图标配置只接受字符串
export const wrongIconType: RouteMeta = { title: 'preview', icon: 1 }
// @ts-expect-error 不能写入不存在的完整图标名
export const missingIcon: IconName = 'ion:layers-typo'
// @ts-expect-error 指定图库后应排除其他库的同名图标
export const wrongSet: IconName<'tabler'> = 'lucide:settings'
