/**
 * @file 补充 Vue Router 路由元信息。
 * @author SGJ
 */
import 'vue-router'
declare module 'vue-router' {
  /** 项目路由必须提供的页面信息。 */
  interface RouteMeta {
    /** 供浏览器标题、菜单和标签页显示的页面名称。 */
    title: string
  }
}
