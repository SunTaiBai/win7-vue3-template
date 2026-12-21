# Layout 组件 API

常规后台从 [AppLayout](#applayout) 开始。需要自己维护路由状态或标签管理器时可用 [Layout](#layout)。布局配置另见 [配置字段](./config.md)。

## AppLayout

在父路由上使用 `component: () => import('@/layouts/AppLayout.vue')`。组件自动读取 [src/config/layout.ts](../../src/config/layout.ts)，支持传入菜单、标签跟踪选项及布局插槽。所有使用此入口的页面共享默认配置。完整配置见[路由接入](./quick-start.md)。

## RouterLayout

只需要路由、菜单、标签缓存及插槽时，可直接导入 `@/layouts/RouterLayout.vue`。支持 `config`、`menus` 和 `trackHiddenTabs`，可选 `theme` 传入布局的独立主题或 `false`。组件无偏好设置依赖。

## BasicLayout

```vue
<script setup lang="ts">
import BasicLayout from '@/layouts/BasicLayout.vue'
import type { LayoutConfig, Preferences } from '@/layouts'

const config: LayoutConfig = { mode: 'mixed', content: { keepAlive: true } }
const preferences: Preferences = { allow: ['mode', 'sidebar.width'], modes: ['sidebar', 'mixed'] }
</script>

<template>
  <BasicLayout
    :config="config"
    :preferences="preferences"
  >
    <template #toolbar>值班中心</template>
  </BasicLayout>
</template>
```

作为父路由组件或其外壳使用。它读取所在层的路由记录，在内部渲染 `RouterView`，点击菜单调用 `router.push(key)`。业务侧监听路由变化即可。需要接管点击事件时用 [Layout](#layout)。

| 属性              | 类型                                     | 省略时的行为                                                                     |
| ----------------- | ---------------------------------------- | -------------------------------------------------------------------------------- |
| `project`         | `LayoutProject`                          | 不读取项目文件。显式传入时优先于 `config`，单独传的 `preferences` 优先于项目权限 |
| `config`          | [LayoutConfig](./config.md#layoutconfig) | 侧边导航，使用项目默认外观                                                       |
| `menus`           | `LayoutMenuItem[]`                       | 从路由生成菜单。传入空数组会隐藏所有菜单项                                       |
| `preferences`     | `boolean` 或 `PreferenceOptions`         | 关闭设置、快捷键和偏好存储                                                       |
| `trackHiddenTabs` | `boolean`                                | 默认关闭。启用偏好设置时自动跟踪隐藏标签，缓存还需 `content.keepAlive`           |

### PreferenceOptions

| 字段         | 类型与默认值                                | 说明                                                              |
| ------------ | ------------------------------------------- | ----------------------------------------------------------------- |
| `allow`      | 必填，`'all'` 或 `readonly PreferenceKey[]` | `[]` 关闭。字段可按父路径授权。完整权限才开放导入、导出和页面拾取 |
| `modes`      | `readonly LayoutMode[]`，默认全部           | 缩小模式列表。仍需 `mode` 权限才可手动切换                        |
| `storageKey` | `string`，默认未设置                        | 指定后写入 `sessionStorage`，建议按用户和版本隔离                 |

`PreferenceKey` 可取布局顶层字段、嵌套字段路径或 `theme`。普通背景和工业背景的权限不同，详见[按角色生成白名单](./preferences.md#按角色生成白名单)。

## Layout

| 属性        | 类型               | 说明                               |
| ----------- | ------------------ | ---------------------------------- |
| `config`    | `LayoutConfig`     | 可选，省略时使用侧边导航           |
| `menus`     | `LayoutMenuItem[]` | 可选，默认空数组，需调用方提供     |
| `activeKey` | `string`           | 可选，当前菜单键。组件同时高亮祖先 |
| `maximized` | `boolean`          | 默认关闭，开启时临时隐藏头部和侧栏 |

**事件**　`@select="onSelect"`，处理函数签名为 `(key: string) => void`。选中键由外部更新。混合导航点击一级分组时会寻找可用叶子。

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

## 插槽

| 插槽                   | 适用位置                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `#toolbar`             | 默认顶栏末尾增加用户信息或操作按钮，保留原有导航和设置入口                           |
| `#header`              | 替换整个默认顶栏，同时替换内部工具栏、折叠按钮和面包屑，已授权的设置入口移到右侧悬浮 |
| `#sidebar="{ menus }"` | 接收当前侧栏分支，替换默认菜单                                                       |
| `#sidebar-logo`        | 侧栏或通栏左侧标题的自定义标识，显式配置的 `brand.logo` 优先                         |
| `#breadcrumb`          | 替换侧边模式的默认面包屑                                                             |
| `#icon="{ item }"`     | 自定义菜单、面包屑及标签图标，注意标签传入的是标签记录                               |
| `#footer`              | 自定义页脚，建议同时设置 `footer.enabled: true`                                      |
| 默认插槽、`#tabs`      | 纯 `Layout` 可自行提供。使用 `BasicLayout` 时这两处由路由出口和标签管理器占用        |

导航序列里的 `{ type: 'slot', name: 'shift' }` 对应 `<template #shift>白班</template>`。请避开表格里的内置插槽名，见[工业导航编排](./industrial.md#选择菜单排列方式)。

## LayoutMenuItem

| 属性       | 类型               | 说明                                                 |
| ---------- | ------------------ | ---------------------------------------------------- |
| `key`      | `string`，必填     | 整棵树唯一。使用路由布局时给叶子填写已注册的完整路径 |
| `title`    | `string`，必填     | 展示名称                                             |
| `icon`     | `string`           | 如 `ion:desktop-outline`，也可通过 `#icon` 自定义    |
| `disabled` | `boolean`          | 默认可用。禁用只影响菜单交互                         |
| `children` | `LayoutMenuItem[]` | 有子节点时作为目录处理                               |

[从路由生成、后台映射和详情页高亮](./menus.md)

## LayoutNavigation 与 LayoutMenu

两者都要求传入 `menus: LayoutMenuItem[]`，可接收 `activeKey` 和 `menu: LayoutConfig['menu']`。选中叶子时发出 `select(key)`，图标插槽为 `#icon="{ item }"`。

| 组件               | 附加属性                                               | 说明                                                                 |
| ------------------ | ------------------------------------------------------ | -------------------------------------------------------------------- |
| `LayoutNavigation` | `brand?: Brand`、`navigation?: Navigation`             | 顶部导航、分组、标题和插槽编排。外层需提供高度                       |
| `LayoutMenu`       | `horizontal?`、`collapsed?`、`mirror?`                 | 布尔开关，缺省均关闭。控制横排、折叠和图片镜像                       |
| `LayoutMenu`       | `level?: number`、`depth?: number`、`flyout?: boolean` | 递归缩进从 0 开始，业务层级从 1 开始，弹出菜单默认关闭。一般无需传入 |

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

## LayoutBrand 与 LayoutBackground

| 组件               | 参数                                                                                         | 行为                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `LayoutBrand`      | 必填 `brand: Brand`，可选 `collapsed: boolean`                                               | 默认插槽替换标题内容。`#logo` 在未指定图片时生效                         |
| `LayoutBackground` | `background?: Background`、`paint?: Paint`、`mirror?: boolean`、`transparentImage?: boolean` | 绘制区域装饰，容器需有尺寸、定位及独立层叠上下文。单色简写由外层容器绘制 |

## 工具函数

从 `@/layouts` 按名称导入，类型用 `import type`。完整配置示例见[布局预设](./config.md#布局预设)。

| 签名                            | 返回值             | 说明                                                       |
| ------------------------------- | ------------------ | ---------------------------------------------------------- |
| `routeMenus(routes, base = '')` | `LayoutMenuItem[]` | `routes` 接收只读路由记录数组，`base` 是相对子路由的父路径 |
| `mergeLayoutConfig(...parts)`   | `LayoutConfig`     | 依次递归合并配置，数组整体替换，不修改传入值               |
| `defineLayout(project)`         | `LayoutProject`    | 校验配置所属的模式，原样返回项目定义                       |
| `modeConfig(project, mode?)`    | `LayoutConfig`     | 读取当前或指定模式的结构和外观                             |
| `modeTheme(mode, project?)`     | `LayoutTheme`      | 解析模式默认主题，返回 `false` 时跟随全局                  |
| `defineLayoutStyle(style)`      | `ProjectStyle`     | 提供类型检查和补全，原样返回外观定义                       |
