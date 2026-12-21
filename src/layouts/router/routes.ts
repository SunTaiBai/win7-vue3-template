/**
 * @file 从路由记录生成可见菜单树。
 * @author SGJ
 */
import type { LayoutMenuItem } from '../types'
import type { RouteRecordRaw } from 'vue-router'
// 路由路径作为菜单键，带必填参数的详情页可指定 meta.activeMenu。
export function routeMenus(routes: readonly RouteRecordRaw[], base = ''): LayoutMenuItem[] {
  return routes.flatMap((route) => {
    const meta = route.meta
    if (meta?.hideInMenu) return []
    const key = route.path.startsWith('/')
      ? route.path
      : `${base.replace(/\/$/, '')}/${route.path}`.replace(/\/$/, '') || '/'
    const children = routeMenus(route.children ?? [], key)
    if (!meta?.title || key.includes(':')) return children
    return [
      {
        key,
        title: meta.title,
        icon: typeof meta.icon === 'string' ? meta.icon : undefined,
        children,
      },
    ]
  })
}
