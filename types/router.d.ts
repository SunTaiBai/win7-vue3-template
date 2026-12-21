/**
 * @file 补充 Vue Router 路由元信息。
 * @author SGJ
 */
import 'vue-router'

import type { DockOptions } from '../src/components/DockLayout/types'
import type { IconValue } from '../src/components/icons'
declare module 'vue-router' {
  /** 项目路由必须提供的页面信息。 */
  interface RouteMeta {
    /** 供浏览器标题、菜单和标签页显示的页面名称。 */
    title: string
    /** 导航和停靠面板使用的图标。 */
    icon?: IconValue
    /** 显式注册到工作台，独立于导航菜单的显示配置。 */
    dock?: boolean | DockOptions
  }
}
