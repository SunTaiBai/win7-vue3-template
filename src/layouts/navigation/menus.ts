/**
 * @file 菜单分组、路径查找和导航元素解析。
 * @author SGJ
 */
import type { Brand, ElementSpec, ItemStyle, LayoutMenuItem, Navigation } from '../types'
/** 逐层查找首个可进入的页面，跳过禁用目录和没有可用页面的分支。 */
export function firstLeaf(item: LayoutMenuItem): LayoutMenuItem | undefined {
  if (item.disabled) return
  if (!item.children?.length) return item
  for (const child of item.children) {
    const leaf = firstLeaf(child)
    if (leaf) return leaf
  }
  return undefined
}

/** 按显式分组、标题序号或分割规则拆分菜单，未指定时平分。 */
export function splitMenus(
  menus: LayoutMenuItem[],
  nav: Navigation = {},
  position?: Brand['position'],
): [LayoutMenuItem[], LayoutMenuItem[]] {
  const split = nav.split
  if (typeof split === 'object' && 'left' in split) {
    const pool = new Map(menus.map((m) => [m.key, m]))
    /** 按键取出尚未分配的菜单，避免重复展示。 */
    function pick(keys: string[]) {
      return keys.flatMap((k) => {
        const m = pool.get(k)
        pool.delete(k)
        return m ? [m] : []
      })
    }
    const left = pick(split.left),
      right = pick(split.right)
    return [left, [...right, ...pool.values()]]
  }
  let count = nav.extraSide === 'right' ? Math.floor(menus.length / 2) : Math.ceil(menus.length / 2)
  if (typeof position === 'number') count = position
  else if (typeof split === 'number') count = split
  else if (typeof split === 'object') {
    const i = menus.findIndex((m) => m.key === split.after)
    if (i >= 0) count = i + 1
  }
  return [menus.slice(0, Math.max(0, count)), menus.slice(Math.max(0, count))]
}
/** 递归查找从根到目标项的路径，未命中时返回空数组。 */
export function trail(menus: LayoutMenuItem[], key?: string): LayoutMenuItem[] {
  for (const m of menus) {
    if (m.key === key) return [m]
    const nested = m.children && trail(m.children, key)
    if (nested?.length) return [m, ...nested]
  }
  return []
}
/** 将自定义编排中的菜单引用关联到实际菜单项。 */
export function elements(items: ElementSpec[], menus: LayoutMenuItem[]) {
  return items.map((item) => ({
    item,
    menu: item.type === 'menu' ? menus.find((m) => m.key === item.key) : undefined,
  }))
}
/** 检查任一交互状态是否使用图片轮廓。 */
export function hasMenuImage(item?: ItemStyle) {
  return [item, item?.hover, item?.active, item?.disabled].some((state) => {
    const bg = state?.background
    return Array.isArray(bg) ? bg.some((layer) => !!layer.image) : !!bg?.image
  })
}

/** 根据标题、分组与自定义编排计算导航结构。 */
export function menuGroups(menus: LayoutMenuItem[], nav: Navigation, brand?: Brand) {
  const pos = brand?.enabled === false ? false : brand?.position
  const position =
    pos === 'sidebar' ? 'start' : (pos ?? (nav.split !== undefined ? 'center' : 'start'))
  const centered = !!brand && position === 'center' && !nav.items
  const divided = centered || typeof position === 'number' || nav.split !== undefined
  const [left, right] = divided ? splitMenus(menus, nav, position) : [menus, []]
  return { position, centered, divided, left, right }
}
