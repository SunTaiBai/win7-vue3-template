/**
 * @file 菜单样式继承。递归菜单只依赖可选的布局上下文，可单独使用。
 * @author SGJ
 */
import { merge } from '../config'

import type { ItemStyle, LayoutConfig } from '../types'
import type { MenuArea, MenuSize } from './model'
import type { resolveStyle } from './resolve'
import type { ComputedRef, InjectionKey, ShallowRef } from 'vue'

/** 注入当前布局实例的外观；工业或独立使用时不生成普通菜单样式。 */
export const layoutStyleKey: InjectionKey<ComputedRef<ReturnType<typeof resolveStyle>>> =
  Symbol('layout-style')
/** 由可选编辑器指定单个菜单项的临时外观，不改路由、禁用标记或持久化配置。 */
export interface MenuPreview {
  /** 同一服务端菜单可同时出现在混合布局的顶部与侧边。 */
  area: MenuArea
  /** 菜单项在此区域内的键。 */
  key: string
  /** 仅模拟视觉状态。 */
  state: 'normal' | 'hover' | 'active' | 'disabled'
}
export const menuPreviewKey: InjectionKey<ShallowRef<MenuPreview | undefined>> =
  Symbol('menu-preview')
/** 在区域样式上应用菜单树覆盖。切换弹层不重置业务层级。 */
export function itemStyle(
  menu: LayoutConfig['menu'],
  depth: number,
  key: string,
  popup = false,
  size?: MenuSize,
): ItemStyle {
  const base = size
    ? {
        ...(popup ? {} : menu?.item),
        height: size.height,
        iconSize: size.iconSize,
        showIcon: size.showIcon,
        contentGap: size.contentGap,
      }
    : menu?.item
  const level = menu?.levels?.[depth]
  const item = menu?.overrides?.[key]
  return (merge(merge(base, level), item) ?? {}) as ItemStyle
}
