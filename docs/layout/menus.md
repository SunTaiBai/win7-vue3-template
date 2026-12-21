# 菜单、详情页与缓存

先确认菜单数据来自哪里。业务路由已包含完整标题和层级时，省略 `menus` 就能使用自动菜单。后台按用户下发菜单时，显式传入 `menus`。两种方式都要求叶子页面有对应路由。

## 自动生成

[routeMenus](../../src/layouts/router/routes.ts) 从当前布局所在父路由的 `children` 递归生成菜单，保留声明顺序。相对子路径拼接为完整路径，绝对子路径直接作为菜单键。省略 `menus` 才会自动生成，显式传入 `[]` 会显示空菜单。

| 路由字段          | 用途和边界                                                                                               |
| ----------------- | -------------------------------------------------------------------------------------------------------- |
| `meta.title`      | 菜单名、标签名和浏览器标题。项目的 [RouteMeta](../../types/router.d.ts) 要求提供 `meta` 时包含字符串标题 |
| `meta.icon`       | 字符串图标名，例如 `ion:desktop-outline`。标签图标也来自路由元信息                                       |
| `meta.hideInMenu` | 为 `true` 时跳过整个分支。页面仍可通过路由访问                                                           |
| `meta.activeMenu` | 覆盖当前高亮键。详情页填列表的完整路径，避免菜单失去高亮                                                 |
| `meta.affix`      | 页面首次访问时将标签设为固定，未访问时不会预先创建                                                       |
| `redirect`        | 让直接访问目录路径时有默认落点。混合导航点击一级菜单会逐级选择第一个可用叶子                             |

没有标题或完整路径含 `:` 的记录自身不生成菜单，仍递归处理其子项。需要参数的页面应从业务操作进入。目录不提供 `component` 时，叶子直接在外壳展示。如果给目录增加自己的组件，记得在该组件放置 `<RouterView />`。

混合导航同时显示顶栏和侧栏时，点击一级入口会跳过禁用目录和没有可用页面的分支。若整个分组没有可用页面，一级入口显示为禁用。只保留顶栏时可以用下拉菜单进入任意子页面，只保留侧栏时可以在侧栏展开全部层级。窄屏打开抽屉后，按 `Esc` 可关闭并返回菜单按钮。

## 详情页保持列表高亮

在 `devices` 的 `children` 里添加下列两项。点击列表操作时执行 `router.push('/ops/devices/detail/42')`。详情页不会占用菜单位置，浏览器地址和标签名仍然会切换。

```ts
{ path: 'list', component: page, meta: { title: '设备列表' } },
{
  path: 'detail/:id',
  component: page,
  meta: { title: '设备详情', hideInMenu: true, activeMenu: '/ops/devices/list' },
},
```

这里的 `page` 复用[完整示例](./quick-start.md#完整接入示例)中的组件加载函数。实际业务可分别指定列表和详情组件。

## 手动菜单和后台数据

给[完整示例](./quick-start.md#完整接入示例)中的外壳添加以下变量，并把模板改成 `<BasicLayout :config="config" :menus="menus" :preferences="preferences" />`。这个示例展示只开放概览和部分设备功能的用户视图。

```ts
import type { LayoutMenuItem } from '@/layouts'

const menus: LayoutMenuItem[] = [
  { key: '/ops/overview', title: '运行概览', icon: 'ion:layers-outline' },
  {
    key: '/ops/devices',
    title: '设备管理',
    icon: 'ion:desktop-outline',
    children: [
      { key: '/ops/devices/list', title: '设备列表', icon: 'ion:list-outline' },
      { key: '/ops/devices/maintenance', title: '检修记录', disabled: true },
    ],
  },
]
```

- `BasicLayout` 点击叶子时执行 `router.push(key)`，默认用 `route.path` 高亮。建议每个键都是唯一的绝对路径，不带查询串。后台返回业务 ID 时，先映射到项目已注册的路径。
- 接口异步返回时可以从 `ref<LayoutMenuItem[]>([])` 开始，拿到授权数据后整体赋值。动态注册路由时，显式传入同步更新的菜单树，避免依赖原始的静态 `children`。
- 菜单数据不会自动注册页面，也不会替代访问控制。前端应结合路由守卫，服务端按用户权限校验每次数据请求。
- 在开发页 `/icons` 搜索并复制完整图标名，例如 `ion:desktop-outline`、`tabler:settings` 或 `custom:pump`。未注册图库的字符串按文字显示。仅后台返回的名称无法从前端源码推断，构建前可在 PowerShell 设置 `$env:ICON_NAMES='ion:desktop-outline,tabler:settings'`，或[单独部署离线图库](../icons.md#构建与部署)。

## 后台数据约定

项目没有内置菜单接口。下例演示后端返回业务编码时的一个约定。将编码映射到已注册的路径，过滤掉暂不支持的功能。数据仍在加载时传入空数组可避免先显示全部静态菜单。

```json
[
  { "code": "devices", "name": "设备列表", "icon": "ion:list-outline" },
  { "code": "alerts", "name": "告警中心", "disabled": true }
]
```

```ts
import type { LayoutMenuItem } from '@/layouts'

type MenuRecord = { code: string; name: string; icon?: string; disabled?: boolean }
const pages = new Map([
  ['devices', '/ops/devices/list'],
  ['alerts', '/ops/alerts'],
])

export function toMenus(records: MenuRecord[]): LayoutMenuItem[] {
  return records.flatMap(({ code, name, icon, disabled }) => {
    const key = pages.get(code)
    return key ? [{ key, title: name, icon, disabled }] : []
  })
}
```

先按接口契约校验响应，再把 `toMenus(records)` 赋给响应式菜单。对多级菜单，目录同样需要唯一键，把子项递归写入 `children`。完整字段见 [LayoutMenuItem](./api.md#layoutmenuitem)。

## 标签与页面缓存

标签按 `route.fullPath` 区分，查询参数或哈希不同可产生多个标签。菜单高亮默认使用 `route.path`，两者可以不同。右键标签可固定、刷新、关闭或关闭其他页，中键关闭非固定标签。关闭当前标签先尝试切到相邻页，固定标签和最后一个标签受到保护。

`content.keepAlive` 默认未开启。启用后按最近访问顺序缓存页面，`content.maxCache` 默认 10。超出容量只淘汰旧实例，标签可能仍在。关闭或刷新标签会释放相应页面状态。整页刷新后标签和组件内存状态不保留。

工业布局默认隐藏标签栏。若同时关闭偏好设置，需传入 `<BasicLayout :config="config" track-hidden-tabs />` 并开启 `content.keepAlive` 才能在隐藏时继续缓存。开放偏好设置时组件会自动跟踪隐藏标签。

::: tip 验证缓存
在应用的 `/layout/devices/list` 搜索“水泵”，切换到运行概览，再从菜单回到设备列表。搜索词应该保留。右键当前标签刷新页面，搜索词应清空。
:::
