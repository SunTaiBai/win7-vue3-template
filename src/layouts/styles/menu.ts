/**
 * @file 菜单样式继承。递归菜单只依赖可选的布局上下文，可单独使用。
 * @author SGJ
 */
import { merge } from '../config'

import type { ItemStyle, LayoutConfig } from '../types'
import type { MenuSize } from './model'
import type { resolveStyle } from './resolve'
import type { ComputedRef, InjectionKey } from 'vue'

/** 注入当前布局实例的外观；工业或独立使用时不生成普通菜单样式。 */
export const layoutStyleKey: InjectionKey<ComputedRef<ReturnType<typeof resolveStyle>>> =
  Symbol('layout-style')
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
