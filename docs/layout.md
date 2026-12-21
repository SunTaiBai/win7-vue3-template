# Layout 中文使用指南

作者 SGJ

这套布局适用于当前项目的 Vue 3、Vue Router、Pinia 和 Naive UI。可以只给一个业务路由分支加布局，首页、登录页和其他独立页面继续使用原有结构。

| 你想做什么                           | 从哪里开始                                                 |
| ------------------------------------ | ---------------------------------------------------------- |
| 先看实际效果                         | 运行 `npm run layout:studio`，或在开发服务器打开 `/layout` |
| 新建带菜单、标签和偏好设置的后台     | [完整接入示例](#完整接入示例)                              |
| 从路由生成菜单，或使用后台返回的菜单 | [菜单与路由](#菜单与路由)                                  |
| 调整标题、工业背景和左右菜单         | [布局预设](#布局预设) · [工业导航与背景](#工业导航与背景)  |
| 切换普通布局风格、调色和导出外观     | [普通布局外观](#普通布局外观)                              |
| 让工业模式默认使用独立深色主题       | [主题联动](#主题联动)                                      |
| 限制最终用户能改哪些字段             | [偏好设置权限](#偏好设置权限)                              |
| 自己控制导航和页面内容               | [独立组件与插槽](#独立组件与插槽)                          |
| 产品不使用布局，检查生产产物         | [按需加载与生产打包](#按需加载与生产打包)                  |

## 选择接入层级

| 入口                                                    | 内置能力                                                   | 调用方负责                                       |
| ------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------ |
| [BasicLayout](../src/layouts/BasicLayout.vue)           | 从子路由生成菜单、跳转、高亮、标签、页面缓存、可选偏好抽屉 | 注册父子路由、配置默认值和授权范围               |
| [Layout](../src/layouts/Layout.vue)                     | 页面区域、菜单、折叠、响应式、可选主题联动                 | 传入菜单和激活键，处理选择事件，用默认插槽放内容 |
| [LayoutNavigation](../src/layouts/LayoutNavigation.vue) | 顶部菜单、分组、标题和自定义元素                           | 提供容器、菜单状态和点击逻辑                     |
| 普通路由                                                | 直接渲染页面                                               | 保持页面独立，无须引入布局模块                   |

业务后台优先使用 `BasicLayout`。它已放置子路由出口和设置入口，父页面只需渲染一个组件。项目现有的 [App.vue](../src/App.vue)、[启动入口](../src/core/bootstrap.ts) 和 [路由插件](../src/core/plugins/index.ts) 可以保持原样。

## 完整接入示例

下面新增一个可随产品发布的 `/ops` 运维模块。示例用两个 Vue 文件和一个路由文件，不依赖开发环境的演示页面。完成后访问 `/ops`，默认打开概览。四个顶层菜单分别是概览、设备管理、告警和报表。

### 第一步　创建布局外壳

新建 `src/views/ops/OpsLayout.vue`。这里仅允许用户切换三种布局、调整少量尺寸和打开主题面板。工业底图由项目管理。

```vue
<script setup lang="ts">
import BasicLayout from '@/layouts/BasicLayout.vue'

import type { LayoutConfig, PreferenceOptions } from '@/layouts'

const config = {
  mode: 'sidebar',
  brand: { title: '园区运维中心' },
  sidebar: { width: 232, collapsedWidth: 64 },
  content: { keepAlive: true, maxCache: 8, padding: 20 },
} satisfies LayoutConfig

const preferences = {
  allow: ['mode', 'sidebar.width', 'content.padding', 'tabbar.enabled', 'theme'],
  modes: ['sidebar', 'mixed', 'industrial'],
  storageKey: 'ops:layout:v1',
} satisfies PreferenceOptions
</script>

<template>
  <BasicLayout
    :config="config"
    :preferences="preferences"
  />
</template>
```

### 第二步　创建可交互的业务页

新建 `src/views/ops/OpsPage.vue`。为了方便复制，示例的几个路由共用这一个页面，通过路由参数和标题区分内容。实际项目可逐个换成独立页面。

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { NButton, NCard, NInput, NSpace } from 'naive-ui'

const route = useRoute()
const router = useRouter()
const keyword = ref('')

function openDevice() {
  void router.push('/ops/devices/detail/42')
}
</script>

<template>
  <NCard :title="route.meta.title">
    <NSpace vertical>
      <NInput
        v-model:value="keyword"
        clearable
        placeholder="输入文字后切换菜单，检查页面缓存"
      />
      <NButton
        v-if="route.path === '/ops/devices/list'"
        @click="openDevice"
      >
        查看 42 号设备
      </NButton>
      <template v-if="route.params.id">
        设备编号 {{ route.params.id }}
        <NButton @click="router.push('/ops/devices/list')">返回设备列表</NButton>
      </template>
    </NSpace>
  </NCard>
</template>
```

### 第三步　定义路由树

新建 `src/router/ops.ts`。父路由负责加载外壳，目录路由只负责分组，叶子路由提供页面。这里所有子路径均相对于父路径书写。

```ts
import type { RouteRecordRaw } from 'vue-router'

const page = () => import('@/views/ops/OpsPage.vue')

export const opsRoute = {
  path: '/ops',
  component: () => import('@/views/ops/OpsLayout.vue'),
  redirect: '/ops/overview',
  meta: { title: '园区运维中心' },
  children: [
    {
      path: 'overview',
      component: page,
      meta: { title: '运行概览', icon: 'ion:layers-outline', affix: true },
    },
    {
      path: 'devices',
      redirect: '/ops/devices/list',
      meta: { title: '设备管理', icon: 'ion:desktop-outline' },
      children: [
        {
          path: 'list',
          component: page,
          meta: { title: '设备列表', icon: 'ion:list-outline' },
        },
        {
          path: 'maintenance',
          component: page,
          meta: { title: '检修记录', icon: 'ion:construct-outline' },
        },
        {
          path: 'detail/:id',
          component: page,
          meta: {
            title: '设备详情',
            hideInMenu: true,
            activeMenu: '/ops/devices/list',
          },
        },
      ],
    },
    {
      path: 'alerts',
      component: page,
      meta: { title: '告警中心', icon: 'ion:notifications-outline' },
    },
    {
      path: 'reports',
      component: page,
      meta: { title: '统计报表', icon: 'ion:bar-chart-outline' },
    },
  ],
} satisfies RouteRecordRaw
```

### 第四步　注册并验收

打开 [src/router/index.ts](../src/router/index.ts)，在顶部导入 `import { opsRoute } from './ops'`，然后在已有的 `routes` 数组中追加一项。保留文件后面的开发路由和兜底路由。不要把正式模块放进 `if (import.meta.env.DEV)`。

```ts
export const routes: RouteRecordRaw[] = [
  { path: '/', component: () => import('@/views/PortalPage.vue'), meta: { title: 'JSJ 工作台' } },
  { path: '/theme', component: () => import('@/views/theme/index.vue'), meta: { title } },
  opsRoute,
]
```

运行 `npm run dev`，按终端给出的地址打开 `/ops`。如需首页入口，在 [PortalPage.vue](../src/views/PortalPage.vue) 的常规入口列表中加入指向 `/ops` 的链接。部署时让服务器将前端 History 路径回退到 `index.html`。

| 操作                                 | 预期结果                                           |
| ------------------------------------ | -------------------------------------------------- |
| 访问 `/ops`                          | 地址变为 `/ops/overview`，概览标签固定             |
| 打开设备列表，输入“水泵”，再进入详情 | 详情有独立标签，菜单仍高亮设备列表                 |
| 返回列表                             | “水泵”仍在，刷新该标签后清空                       |
| 打开齿轮，切换到工业布局             | 标题居中，左右各两个不同入口，首次使用深色工业蓝   |
| 检查偏好抽屉                         | 只显示授权且适用的设置，没有背景编辑或高级导入导出 |
| 回到侧边导航                         | 恢复原主题和该模式的偏好                           |

如果不需要外壳文件，可直接把父路由的 `component` 改为 `() => import('@/layouts/BasicLayout.vue')`，在同一条路由上设置 `props: { config, preferences }`。两个对象需要在路由文件中定义或导入。省略 `props` 时使用默认侧边导航并关闭布局设置。

## 菜单与路由

### 自动生成

[routeMenus](../src/layouts/routes.ts) 从当前布局所在父路由的 `children` 递归生成菜单，保留声明顺序。相对子路径拼接为完整路径，绝对子路径直接作为菜单键。省略 `menus` 才会自动生成，显式传入 `[]` 会显示空菜单。

| 路由字段          | 用途和边界                                                                                            |
| ----------------- | ----------------------------------------------------------------------------------------------------- |
| `meta.title`      | 菜单名、标签名和浏览器标题。项目的 [RouteMeta](../types/router.d.ts) 要求提供 `meta` 时包含字符串标题 |
| `meta.icon`       | 字符串图标名，例如 `ion:desktop-outline`。标签图标也来自路由元信息                                    |
| `meta.hideInMenu` | 为 `true` 时跳过整个分支。页面仍可通过路由访问                                                        |
| `meta.activeMenu` | 覆盖当前高亮键。详情页填列表的完整路径，避免菜单失去高亮                                              |
| `meta.affix`      | 页面首次访问时将标签设为固定，未访问时不会预先创建                                                    |
| `redirect`        | 让直接访问目录路径时有默认落点。混合导航点击一级菜单会逐级选择第一个可用叶子                          |

没有标题或完整路径含 `:` 的记录自身不生成菜单，仍递归处理其子项。需要参数的页面应从业务操作进入。目录不提供 `component` 时，叶子直接在外壳展示。如果给目录增加自己的组件，记得在该组件放置 `<RouterView />`。

### 手动菜单和后台数据

给第一步的外壳添加以下变量，并把模板改成 `<BasicLayout :config="config" :menus="menus" :preferences="preferences" />`。这个示例展示只开放概览和部分设备功能的用户视图。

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
- 在开发页 `/icons` 搜索图标。使用 `ion:名称` 或 `custom:名称`，其他字符串按文字显示。仅后台返回的名称无法从前端源码推断，构建前可在 PowerShell 设置 `$env:ICON_NAMES='ion:desktop-outline,ion:list-outline'`，或[单独部署离线图库](../tools/icons/README.md)。

### 标签与页面缓存

标签按 `route.fullPath` 区分，查询参数或哈希不同可产生多个标签。菜单高亮默认使用 `route.path`，两者可以不同。右键标签可固定、刷新、关闭或关闭其他页，中键关闭非固定标签。关闭当前标签先尝试切到相邻页，固定标签和最后一个标签受到保护。

`content.keepAlive` 默认未开启。启用后按最近访问顺序缓存页面，`content.maxCache` 默认 10。超出容量只淘汰旧实例，标签可能仍在。关闭或刷新标签会释放相应页面状态。整页刷新后标签和组件内存状态不保留。

工业布局默认隐藏标签栏。若同时关闭偏好设置，需传入 `<BasicLayout :config="config" track-hidden-tabs />` 并开启 `content.keepAlive` 才能在隐藏时继续缓存。开放偏好设置时组件会自动跟踪隐藏标签。

## 布局预设

`config.mode` 选择结构，同时引入该结构的默认配置。一般只需要写差异，例如 `{ mode: 'industrial', brand: { title: '能源中心' } }`。可用模式以 [modes.ts](../src/layouts/modes.ts) 为准，完整字段和单位见 [types.ts](../src/layouts/types.ts)。

| 模式         | 导航和标题                         | 默认值及约束                                                                          |
| ------------ | ---------------------------------- | ------------------------------------------------------------------------------------- |
| `sidebar`    | 左侧菜单，标题默认在侧栏顶部       | 默认模式。展开宽 224 px，收起宽 60 px，顶栏高 50 px                                   |
| `horizontal` | 菜单全部置顶，标题在起始位置       | 默认菜单高 40 px，适合单层或下拉导航                                                  |
| `mixed`      | 顶栏显示一级菜单，侧栏显示当前分支 | 标题默认在侧栏顶部。顶部通栏时默认移到顶栏左侧，可用 `brand.position: false` 隐藏     |
| `industrial` | 中央标题，两侧独立菜单             | 顶栏高 84 px，标题 424 × 66 px，菜单 156 × 44 px，间距 −12 px，默认关闭标签栏和面包屑 |
| `screen`     | 全屏业务内容                       | 强制关闭顶栏、标签栏和页脚，不渲染侧栏。默认内容边距为 0                              |

侧边或混合布局在宽度不超过 760 px 时将侧栏改为抽屉。此时即便隐藏了顶栏，也会保留用于展开菜单的顶部区域。布局根容器默认高 `100vh`，内嵌业务页通常由内容区负责滚动，避免再给业务页设置一层 `100vh`。

### 复用配置

公共默认值见 [config.ts](../src/layouts/config.ts)。解析时先应用公共值，再使用当前模式的预设，再合并调用方和已授权的用户配置，最后落实模式约束。对象按字段递归合并，数组整体替换。需要在业务配置间复用时使用 `mergeLayoutConfig`，避免浅拷贝覆盖同一对象下的其他字段。

```ts
import { mergeLayoutConfig } from '@/layouts'
import { industrial } from '@/layout-presets/industrial'

export const plantLayout = mergeLayoutConfig(industrial, {
  brand: { title: '能源调度中心', text: { fontSize: 22 } },
  navigation: { gap: -10, extraSide: 'right' },
  menu: {
    item: { width: 148, contentGap: 6 },
    overrides: { '/ops/alerts': { fontWeight: 700 } },
  },
  tabbar: { enabled: true },
  content: { keepAlive: true, maxCache: 12 },
})
```

把 `plantLayout` 传给 `:config` 即可。另有 `@/layout-presets/horizontal`、`@/layout-presets/mixed` 和 `@/layout-presets/screen` 的同名导出。侧边导航直接写 `mode: 'sidebar'`。如希望以后自动跟随内置预设，业务配置尽量只保留需要覆盖的字段。

**切换模式时的继承范围**　初始 `config` 属于它指定的模式。通过偏好抽屉切换到其他模式时，仅跨模式带入 `brand.title`、`brand.logo`、`brand.enabled`、`content.keepAlive` 和 `content.maxCache`，其余字段使用目标模式的预设和该模式已保存的草稿。例如示例切到工业模式时保留“园区运维中心”，内容边距采用工业预设的 16 px。用户在某个模式中改的标题也保存在该模式的草稿中。

## 普通布局外观

**快速试用**　打开 `/layout`，按 `Alt + ,`，在“布局”选择侧边、顶部、混合或全屏，再到“外观”选择风格。切换风格保留菜单结构、路由、主题和你逐项修改的值。工业布局继续使用自己的背景图层、菜单切片与主题，不读取普通外观。

### 给整个项目换一种风格

打开 [layoutStyle.ts](../src/config/layoutStyle.ts)，只改 `preset` 即可应用到所有未单独设置风格的普通布局。项目默认使用经典。七种风格的具体差异见 [presets.ts](../src/layouts/styles/presets.ts)。

| 风格 | 配置值    | 主要变化                                                 |
| ---- | --------- | -------------------------------------------------------- |
| 经典 | `default` | 保留现有导航和浏览器式弧边标签，菜单字号与圆角随主题变化 |
| 简约 | `simple`  | 透明选中背景、左侧标识线和下划线标签                     |
| 圆润 | `rounded` | 胶囊菜单、圆角卡片标签和较宽的间距                       |
| 紧凑 | `compact` | 减少留白、缩小菜单字体，隐藏标签图标                     |
| 卡片 | `card`    | 顶栏与侧栏使用阴影，内容区增加外边距和圆角               |
| 清透 | `mist`    | 顶栏和侧栏叠加主题渐变，顶部选中菜单带下划线             |
| 品牌 | `brand`   | 顶栏使用主题主色和配套文字色，侧栏用竖线标记选中项       |

例如让整个项目使用简约风格，只给顶部导航使用圆润风格，深色模式下单独调整选中背景。下面的内容可直接放进 `src/config/layoutStyle.ts`。

```ts
import { defineLayoutStyle } from '../layouts/styles/model'

export default defineLayoutStyle({
  preset: 'simple',
  menu: {
    fontSize: 14,
    gap: 4,
    active: { color: 'accent', background: 'primary/12' },
  },
  dark: {
    menu: { active: { background: 'primary/24' } },
    sidebar: { background: 'elevated' },
  },
  modes: {
    horizontal: { preset: 'rounded', menu: { active: { indicator: 'bottom' } } },
    mixed: { tabs: { style: 'card', showClose: 'hover' } },
  },
})
```

只修改某个业务入口时，直接给 `BasicLayout` 或 `Layout` 的 `:config` 加 `appearance`。下面的例子还将用户权限限定为切换风格、修改菜单选中背景，以及单独调整深色选中背景。

```vue
<script setup lang="ts">
import { BasicLayout, type LayoutConfig, type PreferenceOptions } from '@/layouts'

const config: LayoutConfig = {
  mode: 'sidebar',
  appearance: {
    preset: 'card',
    tabs: { style: 'line', showIcon: false },
    transition: { page: 'fade', duration: 180 },
  },
}
const preferences: PreferenceOptions = {
  allow: [
    'appearance.preset',
    'appearance.menu.active.background',
    'appearance.dark.menu.active.background',
  ],
  storageKey: 'ops:appearance:v1',
}
</script>

<template>
  <BasicLayout
    :config="config"
    :preferences="preferences"
  />
</template>
```

### 通栏顶栏与分离式侧栏

在“布局”选择侧边导航或混合导航。将“顶栏位置”设为“顶部通栏”，侧栏从顶栏下方开始，标题默认移到顶栏左侧。“标题 → 标题位置”可以把它放回侧栏顶部。打开“分离式侧栏”即可看到四周留白、圆角和阴影。两个开关可独立使用，现有页面默认维持原来的结构。

用下例替换 `OpsLayout.vue` 中的 `config`，保留原有类型导入和模板。要在开发时试用全部编辑功能，可暂时把 `:preferences` 的值设为 `true`。示例假设图片位于 `public/images/rail.webp` 且项目部署在站点根目录。实际接入时换成自己的图片地址，或用 Vite 导入图片后把导入值传给 `image`。只想试布局时可删除图片层。

```ts
import type { LayoutConfig } from '@/layouts'

const config = {
  mode: 'mixed',
  header: { placement: 'full' },
  sidebar: { detached: true },
  appearance: {
    preset: 'mist',
    header: { background: { gradient: { angle: 110, colors: ['surface', 'elevated'] } } },
    sidebar: {
      margin: [12, 12, 12, 12],
      padding: [8, 10, 8, 10],
      radius: 12,
      linkWorkspace: true,
      collapsedMode: 'plain',
      background: [
        { color: 'surface' },
        {
          image: '/images/rail.webp',
          size: 'cover',
          position: 'center',
          mask: 'surface',
          maskOpacity: 0.65,
        },
      ],
    },
    menu: { fontSize: 14, active: { iconColor: 'currentColor' } },
    topMenu: { active: { color: 'accent', indicator: 'bottom' } },
    sideMenu: { active: { background: 'primary/16', indicator: 'left' } },
    popupMenu: { height: 36, hover: { background: 'primary/10' } },
  },
  menu: {
    levels: { 2: { fontWeight: 600 } },
    overrides: { '/ops/devices/list': { active: { color: 'accent' } } },
  },
} satisfies LayoutConfig
```

- 在“外观 → 侧边栏”用“外间距”让整块侧栏和窗口边缘分开，用“内边距”控制菜单列表的留白。点击链条可在统一值和四个独立值之间切换。边距按上、右、下、左排列，圆角从左上角起顺时针排列。兼容旧配置时，单个数字的 `padding` 控制左右，上下沿用 7 px。要精确控制四边，请使用数组。
- `sidebar.detached` 提供默认的 12 px 外间距和圆角，并开启投影、关闭边框。单独调整的值始终优先，关闭分离后要清除这些值可用字段旁的还原按钮。
- `appearance.sidebar.linkWorkspace` 默认开启，标签栏和内容区域跟随侧栏上下留白，右侧与侧栏左侧留白对称。关闭后工作区用自己的间距。窄屏沿用抽屉，收起侧栏后可通过 `collapsedMode` 选择 `inherit` 继承、`plain` 主题底色，或用 `custom` 配合 `collapsedBackground` 单独指定底图。

### 菜单继承和背景编辑

1. 在“外观 → 菜单”先编辑“公共”，再选“顶部”“侧边”或“弹出”微调。每个分区都可以单独切换普通、悬停、选中、禁用四种状态。选中菜单的标识线、图标颜色和文字颜色可分别设定。手动覆盖的分区字段可单独还原。
2. 按原始菜单树层级或业务键定制时使用 `menu.levels` 和 `menu.overrides`，优先级依次为公共、分区、层级、单项。根菜单是第 1 层，混合导航的二级菜单即使移到侧栏也仍是第 2 层。单项键与菜单 `key` 一致。层级与单项使用 `ItemStyle`，普通文字色直接写 `color`，选中背景可以写 `active: { background: { color: 'primary/16' } }`。
3. 区域和各菜单状态的“背景颜色”右侧都有图层按钮。纯色可用主题色或自定义颜色，渐变可调整角度和多个均匀分布的色标，图片可设置适配、位置和遮罩。对透明菜单切片，未另行指定背景的交互状态会沿用普通图片。需要不同选中切片时单独设置选中状态。
4. 展开“高级选项 · 多图层”可叠加背景，数组从底到顶绘制。各图片层可独立调整位置、透明度、缩放和旋转。对照片加 `mask: 'surface'` 可随明暗主题切换遮罩颜色，`maskOpacity` 控制浓度，`fadeMask` 可向下渐隐。模糊只影响底图。
5. 选择本地文件后可以立即预览。含临时图片的整组背景不会写入会话存储，刷新或离开布局前请先导出。导出时图片内嵌为数据地址，大图建议换为项目资源路径。外观导出仅包含视觉配置，若要同时保存顶栏位置、分离开关和逐项菜单配置，请使用“导出配置”或“保存 JSON”。

### 按区域调整与主题联动

| 配置分组                           | 可调内容                                                                                                                                                      |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `menu`                             | 字体、间距、圆角和普通、悬停、选中、禁用四种状态。每种状态可改文字、图标、背景、边框、阴影与透明度，选中标识 `active.indicator` 取 `none`、`left` 或 `bottom` |
| `topMenu`、`sideMenu`、`popupMenu` | 顶部、侧边、弹出菜单的独立样式。还可覆盖菜单高度、图标大小、图标开关和内容间距                                                                                |
| `layout`、`brand`、`popup`         | 整体背景、标题背景、弹出菜单容器。`popup` 可单独设置圆角、边框和投影                                                                                          |
| `sidebar`、`header`、`footer`      | 背景、文字、分隔线和投影。侧栏另有内外边距、四角圆角、折叠背景、边框位置与投影强度                                                                            |
| `tabs`                             | 样式 `chrome`、`card` 或 `line`，间距、圆角、图标、悬停与选中色。非固定标签的 `showClose` 可选 `always`、`hover`、`never`                                     |
| `content`                          | 背景、圆角、投影和容器外边距 `inset`。容器内边距仍用布局配置的 `content.padding`                                                                              |
| `transition`                       | 基础时长 `duration` 使用毫秒，0 关闭过渡。页面切换可选 `fade-slide`、`fade`、`none`，菜单过渡可选 `expand`、`none`                                            |

颜色优先选主题色。`primary/12` 表示当前主题主色、不透明度 12%，换肤后继续跟随。文字可使用 `foreground`、`accent` 或主色底上的 `on-primary`。业务需要固定色时可用 `#1677FF`，已有业务变量时可用 `var(--brand)`。可用语义色见 [colorReference.ts](../src/core/theme/colorReference.ts)。

样式按字段依次应用主题基础值、所选风格、项目公共配置、`modes[当前模式]` 和实例的 `appearance`。已授权的草稿先合入实例配置，同一路径以草稿为准。每一层先读取通用值，再读取该层的 `light` 或 `dark`。例如项目公共配置明确写了 `menu.gap`，切换风格时这个值会保留。省略字段即可继续继承。尺寸使用 px，完整字段和默认值见 [model.ts](../src/layouts/styles/model.ts)。

### 可视化调试和导出

1. 在“外观”编辑“通用”或“仅深色 / 仅浅色”。当前主题另有单独设置时，该设置优先。点击字段旁的还原按钮清除本次覆盖，重新继承项目值。顶部重置按钮会重置当前模式的整个布局草稿。
2. 完整权限下，点抽屉底部“从页面选取配置区域”，再点实际菜单、标签页、侧栏或内容区，可直接展开对应分组。切换结构后，草稿按模式分别保留。
3. 在“高级”点“导出外观 · layoutStyle.ts”。文件基于当前项目外观配置，将当前模式的显式差异合入对应的 `modes` 项，保留主题引用和其他模式已有项目值。其他模式尚未导出的会话草稿不会写入。核对差异后再合入项目文件。若要将某组修改用于所有普通模式，把相应字段移到顶层。
4. `allow: ['appearance']` 开放全部普通外观。仅授权 `appearance.menu` 时不包含 `appearance.dark.menu` 或 `appearance.light.menu`。按需额外开放这些路径。主题窗口由 `theme` 授权，导出工具需要完整权限。关闭偏好设置后，项目外观仍生效。

旧配置里的普通菜单字体、状态颜色、透明度、背景和 `navigation.gap` 在解析时迁移到 `appearance.menu`。普通区域原有的背景迁移到 `appearance` 下的对应区域，旧字段授权仍可用。新旧字段同时存在时以新字段为准。逐个菜单的 `menu.overrides` 继续生效。工业模式保留原字段与负间距。

### 局部 CSS 扩展

需要特殊阴影等细节时，可用业务外层类限定范围。公开的 `--jsj-*` 变量优先于面板值，适合产品固定样式。下面是普通 CSS 示例，若写在父组件的 `scoped` 样式中，可用 `:deep()` 匹配布局根节点。

```css
.ops .jsj-standard[data-layout-mode='mixed'] {
  --jsj-menu-active-background: rgb(var(--color-primary) / 18%);
  --jsj-tabs-radius: 8px;
  --jsj-content-shadow: 0 4px 18px rgb(0 0 0 / 8%);
}
```

只在使用布局的业务模块引入这类样式。无需在应用入口注册面板、引入布局样式或修改主题仓库。内部的 `--_jsj-*` 变量由解析器维护。

## 工业导航与背景

### 选择菜单排列方式

下表使用示例中的四个一级菜单键。左右菜单展示不同功能，无须复制菜单数据。常见情况直接用 `brand.position: 'center'` 和 `navigation.split: 'auto'`。

| 配置                                              | 效果                                                          |
| ------------------------------------------------- | ------------------------------------------------------------- |
| `navigation.split: 'auto'`                        | 按顺序平分，奇数时左侧多一个，`extraSide: 'right'` 可改到右侧 |
| `navigation.split: 2`                             | 前两项放在左组                                                |
| `navigation.split: { after: '/ops/devices' }`     | 在指定键之后分组，找不到时回到自动平分                        |
| `brand.position: 2`                               | 标题按自然顺序插到第二项后，0 表示最前。与视觉居中不同        |
| `navigation.split: { left: [...], right: [...] }` | 按指定键和顺序分配，左组先取，去重，余项追加在右侧            |
| `navigation.items`                                | 完全按给定元素序列渲染，未列出的菜单不会自动补上              |

左右分组时，`center` 以导航容器的可用宽度为准，左右等宽且可横向滚动。外部工具栏会占用宽度。显式 `items` 优先于分组，手动左右数组优先于数字标题位置。标题还可取 `start`、`end` 或 `false`。建议一次只采用一种分组规则。

下面示例将告警调到左侧。将 `navigation` 作为工业布局的同名字段传入，保留 `brand.position: 'center'`。

```ts
import type { Navigation } from '@/layouts'

export const navigation = {
  split: {
    left: ['/ops/overview', '/ops/alerts'],
    right: ['/ops/devices', '/ops/reports'],
  },
  align: 'inner',
  gap: -12,
  mirrorBackground: true,
  left: { offsetX: -4, offsetY: 2 },
  right: { offsetX: 4, offsetY: 2 },
} satisfies Navigation
```

`inner` 靠近标题、`outer` 靠向两端、`even` 均匀分布、`center` 组内居中。单组 `align` 优先于公共值。需要在菜单之间穿插文字、图片或插槽时，改用下列配置，并给 `BasicLayout` 增加 `<template #shift>白班</template>`。

```ts
import type { Navigation } from '@/layouts'

export const customNavigation = {
  items: [
    { type: 'menu', key: '/ops/overview' },
    { type: 'text', text: '生产区' },
    { type: 'menu', key: '/ops/devices' },
    { type: 'brand' },
    { type: 'menu', key: '/ops/alerts' },
    { type: 'menu', key: '/ops/reports' },
    { type: 'spacer' },
    { type: 'divider' },
    { type: 'slot', name: 'shift' },
  ],
} satisfies Navigation
```

自定义序列也支持 `{ type: 'image', src: '/layers.svg', alt: '标识' }`。其中 `menu` 只查找当前传入的顶层菜单。使用序列后左右组定位和组镜像不参与排列。

### 背景图层与菜单状态

工业模式使用独立的“背景”面板。普通布局的图片、渐变和遮罩在[外观](#菜单继承和背景编辑)编辑。内置切片由 [本地素材映射](../src/layouts/art/index.ts) 解析，配置里保留稳定名称，构建后由 Vite 解析实际资源地址。

```ts
import type { LayoutConfig } from '@/layouts'

export const industrialConfig = {
  mode: 'industrial',
  header: {
    height: 84,
    background: [{ image: 'industrial/nav-steel.png', size: '100% 100%' }],
  },
  brand: {
    title: '园区运维中心',
    position: 'center',
    width: 424,
    height: 66,
    text: { fontSize: 24, letterSpacing: 3, offsetY: -1 },
    background: [{ image: 'industrial/title.png', position: 'center' }],
  },
  navigation: { split: 'auto', gap: -12, mirrorBackground: true },
  menu: {
    item: {
      width: 156,
      height: 44,
      align: 'center',
      contentGap: 6,
      background: [{ image: 'industrial/menu.png' }],
      active: {
        background: [{ image: 'industrial/active.png', height: '108%', offsetY: 1 }],
      },
    },
  },
} satisfies LayoutConfig
```

- **图层顺序**　`background` 接受单个对象或从底到顶的数组。用 `[]` 显式清空预设。图层的 `width`、`height`、`offsetX`、`offsetY` 支持数字像素和 CSS 长度，正值分别向右、向下。
- **图片适配**　`size` 默认 `'100% 100%'`，可改为 `'contain'` 或 `'cover'`。`position` 控制图层内图片对齐，`repeat` 控制平铺。`opacity` 为 0 到 1，`scale` 为倍数，`rotate` 为角度，`flipX` 和 `flipY` 控制翻转。右组镜像与水平翻转同时启用时相互抵消。
- **状态覆盖**　先合并 `menu.item` 和 `menu.overrides[菜单键]`，再按禁用、选中、悬停或聚焦、普通的优先顺序取外观。状态未提供背景时沿用普通背景。图片层保留透明轮廓，独立的纯色层仍会绘制。
- **自定义图片**　可直接导入本地文件并赋给 `image`，例如 `import banner from '@/layouts/art/nav-steel.png'` 后设置 `background: [{ image: banner }]`。上传图片会保存为 Data URL，大图建议作为项目静态资源管理。

### 调整工业菜单

- 斜边拼接可以从 `navigation.gap: -14` 和 `menu.item.width: 136` 开始。负值只让同组菜单重叠。使用图片的状态保留透明轮廓，纯色状态沿用配置形状。移除所有状态的菜单图片后可重新编辑形状。
- 在“导航”中展开内边距、导航字体或菜单组定位。用 `menu.item.align` 控制图标、文字和箭头整体的位置，`contentGap` 控制三者之间的间隔。四边内边距按像素设置。字号、字重、字间距、斜体和图标大小均可单独修改，字体名称需在用户设备上可用。
- 两组都可见且都有编辑权限时，定位属性默认联动。水平偏移镜像，垂直偏移与排列同向。点链条解除某项联动，重新开启时以当前侧为准。
- “背景”仅列出当前可见的区域。隐藏顶栏时，菜单、标题和菜单组背景不再列出，重新开启后保留之前的值。

无图片时可选 `rectangle`、`rounded`、`parallelogram`、`trapezoid`，或选择 `custom` 并提供 `clipPath`。工业预设的普通和选中状态均自带图片，需要分别清空，例如 `menu: { item: { background: [], active: { background: [] }, shape: 'trapezoid' } }`。

## 主题联动

[layoutThemes.ts](../src/config/layoutThemes.ts) 决定哪些模式使用独立主题。[工业蓝皮肤](../src/config/themes/industrial.ts) 定义颜色，[主题注册表](../src/config/themes/index.ts) 提供可选键名。进入工业模式时，布局通过应用提供的主题入口切换当前作用域。根节点 CSS 变量、Naive UI 组件和主题面板都读取同一份结果。

当前默认映射如下。若要让顶部导航也拥有独立主题，取消示例中第二项的注释。若要所有模式都跟随全局偏好，将映射改为 `{}` 并保留类型声明。

```ts
import type { PreferenceOverrides } from '@/core/theme/preferences'
import type { LayoutMode } from '@/layouts/types'

export const layoutThemes: Partial<Record<LayoutMode, PreferenceOverrides>> = {
  industrial: { preset: 'industrial', mode: 'dark' },
  // horizontal: { preset: 'blue', mode: 'system', radius: 8 },
}
```

1. 未配置独立映射的模式使用全局偏好。全局初始值在 [theme.ts](../src/config/theme.ts)。
2. 独立模式以项目默认值为基础，叠加本模式映射，再叠加本模式保存的个人修改。全局个人主色不会覆盖工业默认色。切换皮肤会清除自定义主色。
3. 设置 `allow: ['theme']` 可在抽屉中打开主题面板。关闭入口仍会应用已配置的主题映射。主题作用于当前应用，多个独立布局同时挂载时，最近进入的作用域优先。
4. 切换布局、卸载或被 `KeepAlive` 暂存时释放当前作用域，恢复上一个主题。再次进入时读取该模式自己的偏好。单独挂载到未提供主题入口的 Vue 应用时，布局不会主动切换主题。
5. 调整底色、卡片、弹窗、边框等可编辑皮肤文件，调整菜单文字、标题切片或图片位置则修改布局配置。切换主题不会自动替换图片或覆盖显式指定的文字颜色。深色图片配浅色主题时，请同时检查文字对比度。

| 数据                     | 保存位置                                        | 恢复方式                                         |
| ------------------------ | ----------------------------------------------- | ------------------------------------------------ |
| 全局主题                 | `localStorage` 的 `jsj:theme`                   | 全局主题作用域下调用 `useTheme().resetTheme()`   |
| 工业主题                 | `localStorage` 的 `jsj:theme:layout:industrial` | 工业布局生效时调用同一重置方法，仅清除当前作用域 |
| 布局各模式草稿           | `sessionStorage` 的 `preferences.storageKey`    | “重置当前模式”或“高级 → 恢复项目配置”            |
| 标签、页面实例、撤销历史 | 当前组件内存                                    | 整页刷新或销毁相应实例                           |

`theme.ts` 的 `persist: false` 可关闭主题持久化。布局的 `storageKey` 无法更改主题存储键，同一站点的多个工业布局默认共享工业主题。修改布局预设后仍看到旧值时，先检查是否有对应的个人覆盖。关于高级主题变量可继续阅读[主题使用指南](theme-guide.md)。

## 偏好设置权限

将 `preferences` 传给 `BasicLayout` 即可，无需额外挂载面板。默认关闭。开启后点击齿轮或按 `Alt + ,`。侧边导航的入口位于默认顶栏，其他模式或隐藏顶栏时使用右侧悬浮入口。

| 传入方式                                                          | 实际能力                                                |
| ----------------------------------------------------------------- | ------------------------------------------------------- |
| 省略、`:preferences="false"` 或 `:preferences="{ allow: [] }"`    | 无布局齿轮、快捷键和布局偏好存储读写                    |
| `:preferences="true"`                                             | 全部开放，布局草稿只保存在当前实例。布尔值请用 `:` 绑定 |
| `:preferences="{ allow: ['content.padding', 'tabbar.enabled'] }"` | 只开放内容留白和标签栏开关                              |
| `:preferences="{ allow: ['mode'], modes: ['sidebar', 'mixed'] }"` | 可在侧边和混合导航间切换                                |
| `:preferences="{ allow: ['theme'] }"`                             | 只提供主题面板入口，不细分主题变量权限                  |
| `:preferences="{ allow: 'all', storageKey: 'ops:layout:v1' }"`    | 全部功能、当前标签页保存，保存成功时支持分辨率预览      |

### 按角色生成白名单

下面的函数可放在业务模块内。用当前用户的实际角色和稳定用户标识生成参数，登录用户发生变化时重新计算并传给 `:preferences`。

```ts
import type { Preferences } from '@/layouts'

export function preferencesFor(
  role: 'viewer' | 'operator' | 'designer',
  userId: string,
): Preferences {
  if (role === 'viewer') return false
  const storageKey = `ops:layout:v1:${userId}:${role}`
  if (role === 'designer') return { allow: 'all', storageKey }
  return {
    allow: ['mode', 'content.padding', 'sidebar.width', 'theme'],
    modes: ['sidebar', 'mixed'],
    storageKey,
  }
}
```

**授权规则**见 [access.ts](../src/layouts/preferences/access.ts) 和 [SettingsDrawer.vue](../src/layouts/preferences/SettingsDrawer.vue)。

- `allow` 按完整路径或父路径匹配。`brand.title` 仅开放标题，`brand` 覆盖标题组，`menu.item` 覆盖菜单项子字段。路径采用英文配置键，控件清单见 [fields.ts](../src/layouts/preferences/fields.ts)。字段允许写入也要满足显示条件，例如打开缓存才显示缓存上限，侧栏宽度只在有侧栏的模式显示。
- `mode` 允许切换模式，`modes` 约束候选范围。只传 `modes` 不授予切换权。若允许切换且初始模式不在非空候选集合内，将回退到内置顺序中的首个可用项。固定模式时应直接设置 `config.mode` 并去掉 `mode` 授权。
- 工业背景图层统一由 `background` 控制，只有工业布局显示背景面板。仅开放 `menu`、`brand` 或 `header.background` 都无法开放工业背景编辑。若希望修改工业菜单各状态的文字和透明度，需同时授权相应菜单字段，例如 `allow: ['background', 'menu.item']`。普通布局按 `appearance` 下的字段独立授权。
- `allow: ['header.placement', 'sidebar.detached']` 仅开放顶栏位置和分离式侧栏。`appearance.sidebar.background.color` 仅允许调纯色，`appearance.sidebar.background` 开放整个背景编辑器。顶部菜单选中背景用 `appearance.topMenu.active.background`，仅深色时用 `appearance.dark.topMenu.active.background`。若只想开放部分字段，请避免同时授予其父路径。
- `allow: 'all'` 或布尔值 `true` 才提供高级页、页面拾取、导入和导出。即使穷举所有普通字段也不会获得高级能力。想限制用户修改范围时请使用白名单，避免授予全量配置导入能力。
- 读取已保存草稿时会按当前权限重新筛选。切换存储键或业务初始模式会重新读取对应草稿。建议键名包含应用、版本和用户标识。会话存储不可用时本次仍可编辑，刷新可能丢失。
- 权限控制的是布局编辑界面。它不会限制独立的 `/theme` 页面、业务路由或后端接口。向不同角色交付时还要分别处理这些入口。

### 将可视化结果发布为项目默认值

1. 在布局实验室或完整授权的页面调整到目标模式。用“撤销 / 重做”检查改动，最多保留 30 步。
2. 点击“复制配置”或“导出配置”得到 TypeScript 片段，存入业务模块并把导出的 `layoutConfig` 传给 `:config`。需要回到面板继续编辑时，在“高级”选择“保存 JSON”，下次用“导入”读取 JSON。
3. 导出内容为**当前模式解析后的布局快照**，包含当时生效的默认字段。路由、菜单数据、角色权限、其他模式草稿和主题偏好都需要另行管理。只导入来源可信的配置，检查图片地址能否在部署环境使用。
4. 交付前按用户角色收紧 `preferences`。需要让旧用户采用新的项目默认值时，可升级布局存储键的版本，或让用户重置对应模式。重置布局不会清除主题。

## 独立组件与插槽

### 只使用布局外观

下面示例不接 Vue Router，使用任意业务键切换内容。将默认插槽中的卡片换成业务组件即可。此方式没有内置的标签管理或设置抽屉。

```vue
<script setup lang="ts">
import { ref } from 'vue'

import { NCard } from 'naive-ui'

import Layout from '@/layouts/Layout.vue'

const active = ref('home')
const menus = [
  { key: 'home', title: '概览' },
  { key: 'energy', title: '能耗' },
]
</script>

<template>
  <Layout
    :config="{ mode: 'horizontal', brand: { title: '能源中心' } }"
    :menus="menus"
    :active-key="active"
    @select="active = $event"
  >
    <NCard>{{ active === 'home' ? '运行概览' : '能耗统计' }}</NCard>
  </Layout>
</template>
```

| 插槽                   | 适用位置                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `#toolbar`             | 默认顶栏末尾增加用户信息或操作按钮，保留原有导航和设置入口                           |
| `#header`              | 替换整个默认顶栏，同时替换内部工具栏、折叠按钮和面包屑，侧边模式的内嵌齿轮也会被替换 |
| `#sidebar="{ menus }"` | 接收当前侧栏分支，替换默认菜单                                                       |
| `#sidebar-logo`        | 侧栏标题的自定义标识，显式配置的 `brand.logo` 优先                                   |
| `#breadcrumb`          | 替换侧边模式的默认面包屑                                                             |
| `#icon="{ item }"`     | 自定义菜单、面包屑及标签图标，注意标签传入的是标签记录                               |
| `#footer`              | 自定义页脚，建议同时设置 `footer.enabled: true`                                      |
| 默认插槽、`#tabs`      | 纯 `Layout` 可自行提供。使用 `BasicLayout` 时这两处由路由出口和标签管理器占用        |

### 单独使用导航

```vue
<script setup lang="ts">
import { ref } from 'vue'
import LayoutNavigation from '@/layouts/LayoutNavigation.vue'

const active = ref('home')
const menus = [
  { key: 'home', title: '首页' },
  { key: 'device', title: '设备' },
  { key: 'log', title: '日志' },
  { key: 'settings', title: '设置' },
]
</script>

<template>
  <div style="height: 80px">
    <LayoutNavigation
      :menus="menus"
      :active-key="active"
      :brand="{ title: '调度中心', position: 'center' }"
      :navigation="{ split: 'auto', gap: 12 }"
      @select="active = $event"
    />
  </div>
</template>
```

## 布局实验室

运行 `npm run dev` 后从首页进入 `/layout`，或运行 `npm run layout:studio` 直接打开。旧地址 `/layout-demo` 和 `/layout-studio` 会重定向到新路由。实验室及旧地址只在开发环境注册。

1. 默认直接显示运行概览。点击右上角齿轮或按 `Alt + ,` 打开偏好设置。顶部导航、混合导航和隐藏顶栏时，齿轮悬浮在右侧。
2. 拖动抽屉左边缘调整宽度。抽屉没有遮罩，修改会直接作用于当前页面。点击“从页面选取配置区域”后选取标题、菜单、侧边栏等区域，按 Esc 取消。
3. “布局”选择模式，“外观”修改普通布局的风格、区域背景、侧栏间距和分区菜单状态，“导航”调整菜单尺寸、对齐及工业菜单字体，“标题”编辑标识。悬停或聚焦问号查看说明。调色板图标打开主题窗，拖动标题栏可移动窗口。点窗口右上角的关闭按钮退出。
4. 工业模式下打开“背景”，选择菜单项，点击属性旁的链条，将该属性同步到普通、悬浮、选中和禁用状态的同一图层。左右菜单组也能双向同步。再次点击解除，不会撤销已同步的值。链接只用于当前编辑，导出的是各状态实际值。
5. “高级”提供代码、JSON 保存、清除配置和分辨率预览。只导入可信配置。上传图片以内嵌 Data URL 保存，大图片建议改用静态资源地址。存储受限时请先导出配置。

## 按需加载与生产打包

### 先区分三种需求

| 交付目标                       | 采用方式                                                     | 构建与加载行为                                                                   |
| ------------------------------ | ------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| 完全不用 Layout                | 普通路由直接加载业务页面，保持所有布局引用仅在开发分支内     | 生产依赖图不包含布局组件、偏好抽屉和内置布局图片                                 |
| 需要布局，完全不需要布局编辑器 | 从 `@/layouts/Layout.vue` 直接导入纯布局，自行接管导航和内容 | 不通过 `BasicLayout` 引入设置抽屉。布局使用的预设和图片仍可进入产物              |
| 需要路由布局，按角色开放设置   | 使用 `BasicLayout` 和 `preferences`                          | 抽屉异步加载。关闭权限时不显示入口、不主动加载抽屉，生产目录仍可能有对应异步文件 |

**路由懒加载控制首次访问时机。** 只要生产路由保留 `() => import('@/layouts/BasicLayout.vue')` 或引用它的外壳，构建工具就需要为此路径生成代码。隐藏菜单、删除首页按钮、限制角色或传 `false` 都不能保证从生产产物移除布局。

### 完全不用布局时的清单

1. 保留项目原有的 [开发路由分支](../src/router/index.ts) 和 [首页开发入口](../src/views/PortalPage.vue)。它们由 `import.meta.env.DEV` 控制，正式构建会移除。**无须删除源码目录**。若已接入本文示例，移除 `opsRoute` 导入及数组中的该项，或者让普通路由直接指向业务页。
2. 检查应用入口、公共组件、全局插件、路由表和自动扫描逻辑。避免全局注册布局、无条件加载布局样式，或通过 `import.meta.glob` 将示例、布局或图片纳入运行时模块表。只需要类型时用 `import type { LayoutConfig } from '@/layouts'`。
3. 保持布局图片位于 [src/layouts/art](../src/layouts/art/)。放进 `public` 的资源即使没有被引用也可能直接复制到生产目录。项目的 [Tailwind 配置](../tailwind.config.ts) 已排除布局和演示目录的扫描。
4. 执行 `npm run build`，部署本次生成的 `dist`。若服务器沿用旧资源目录，检查是否还留有过去版本的布局文件。
5. 运行下面的检查，直接查看生产构建实际包含的模块。默认模板保留全局主题系统、工业蓝皮肤和主题实验室中的 Naive UI 布局示例，看到 `industrial`、`NLayout` 或 `LayoutSamples` 字样不能单独判定自定义布局被打包。

若产品需要在构建时决定是否包含运维模块，可以移除第四步静态注册的 `opsRoute`，在 [路由列表](../src/router/index.ts) 的兜底路由之前改为以下写法。条件要直接包住组件的动态导入。下面用现有的开发环境条件演示，仅在开发时提供一个简单的布局路由。

```ts
if (import.meta.env.DEV) {
  routes.push({
    path: '/ops',
    component: () => import('@/views/ops/OpsLayout.vue'),
    redirect: '/ops/overview',
    children: [
      {
        path: 'overview',
        component: () => import('@/views/ops/OpsPage.vue'),
        meta: { title: '运行概览' },
      },
    ],
  })
}
```

以上片段依赖示例中的两个 Vue 文件。正式业务也可将条件换成 `import.meta.env.VITE_ENABLE_OPS === 'true'`，并在构建环境设置对应值。关闭时还要移除其他生产路径对该模块的引用。运行时从后台获取的开关无法改变已经生成的文件。

### 如何验证生产依赖

在项目根目录用 PowerShell 执行以下命令。它会使用当前 Vite 配置再做一次内存构建，不覆盖已有 `dist`。脚本检查入口和所有异步块的模块路径，同时列出内置切片文件名。若本次交付要求完全排除布局，发现匹配项时返回非零退出码。

```powershell
@'
import { build } from 'vite'

const result = await build({ logLevel: 'error', build: { write: false } })
const outputs = Array.isArray(result) ? result : [result]
const files = outputs.flatMap(output => output.output)
const modules = files
  .filter(file => file.type === 'chunk')
  .flatMap(file => Object.keys(file.modules))
  .map(id => id.replaceAll('\\', '/'))
  .filter(id => /\/src\/(layouts\/|layout-presets\/|views\/layout-demo\/|config\/layout(Themes|Style)\.ts)/.test(id))
const images = files
  .map(file => file.fileName)
  .filter(name => /(^|\/)(nav-steel|menu|active|title)-[^/]+\.png$/i.test(name))

console.log({ modules: [...new Set(modules)], images })
if (modules.length || images.length) process.exitCode = 1
'@ | node --input-type=module -
```

未接入布局时预期输出 `{ modules: [], images: [] }`。接入完整示例后，可看到 `BasicLayout.vue`、`Layout.vue`、偏好模块和四张工业 PNG。图片文件名用于辅助定位，若业务中也有同名 PNG，请结合模块路径复核。若项目修改了构建输出命名或额外复制静态文件，还需对应检查实际产物。

## 排查常见问题

| 现象                       | 优先检查                                                                              |
| -------------------------- | ------------------------------------------------------------------------------------- |
| 父路由能打开，内容空白     | 是否配置默认重定向或空路径子路由，带组件的中间路由是否提供子路由出口                  |
| 接口有菜单，点击却回到首页 | 叶子键是否对应已注册路径，是否命中最后的兜底重定向                                    |
| 工业模式下找不到背景配置   | 当前是否授权 `background`，目标区域是否开启且实际可见                                 |
| 看不到设置入口             | 是否使用 `BasicLayout`，白名单是否为空，是否用 `#header` 替换了整个顶栏               |
| 改了预设，页面仍用旧值     | 分别检查布局会话草稿和主题个人偏好。导出的完整快照也可能覆盖新默认值                  |
| 正式环境没有 `/layout`     | 该地址仅用于开发，业务路由应按示例注册在开发条件之外                                  |
| 标签隐藏后输入丢失         | 检查 `content.keepAlive`、`maxCache` 和 `track-hidden-tabs`，以及查询参数是否发生变化 |

更多实现可参考 [演示外壳](../src/views/layout-demo/DemoLayout.vue)、[菜单分组](../src/layouts/navigation.ts)、[标签缓存](../src/layouts/useTabs.ts)、[偏好读写](../src/layouts/preferences/usePreferences.ts) 和 [布局测试](../tools/layout-studio/layout.test.ts)。运行 `npm run layout:check` 可执行布局类型检查和测试。
