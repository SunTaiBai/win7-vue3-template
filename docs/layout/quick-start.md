# 接入路由布局

业务后台优先使用 `BasicLayout`。它已放置子路由出口和设置入口，父页面只需渲染一个组件。项目现有的 [App.vue](../../src/App.vue)、[启动入口](../../src/core/bootstrap.ts) 和 [路由插件](../../src/core/plugins/index.ts) 可以保持原样。

## 先跑通一个页面

打开 `src/router/index.ts`，把下面这项放进现有的 `routes` 数组。它复用项目已有的设备列表，适合先验证菜单、默认跳转和设置权限。

```ts{5-8}
{
  path: '/admin',
  component: () => import('@/layouts/BasicLayout.vue'),
  redirect: '/admin/devices',
  props: {
    config: { brand: { title: '设备中心' }, content: { keepAlive: true } },
    preferences: { allow: ['sidebar.width', 'content.padding'] },
  },
  children: [
    {
      path: 'devices',
      component: () => import('@/views/layout-demo/DevicePage.vue'),
      meta: { title: '设备列表', icon: 'ion:desktop-outline' },
    },
  ],
},
```

运行 `npm run dev`，在应用地址后加 `/admin`。看到“设备列表”就说明父路由和子页面已经接通。按 <kbd>Alt</kbd> + <kbd>,</kbd> 检查面板，只应看到侧栏宽度、内容边距两个配置项。

::: tip 接入自己的业务
把 `DevicePage.vue` 换成实际页面。想先体验所有设置，把 `props.preferences` 改成 `true`。项目无需偏好入口时删掉 `preferences` 即可。下方完整示例可独立运行，试用完可删除这条 `/admin` 路由。
:::

## 完整接入示例

下面新增一个可随产品发布的 `/ops` 运维模块。示例用两个 Vue 文件和一个路由文件，不依赖开发环境的演示页面。完成后访问 `/ops`，默认打开概览。四个顶层菜单分别是概览、设备管理、告警和报表。

### 1. 创建布局外壳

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

### 2. 创建业务页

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

### 3. 定义路由树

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

### 4. 注册并验收

打开 [src/router/index.ts](../../src/router/index.ts)，在顶部导入 `import { opsRoute } from './ops'`，然后在已有的 `routes` 数组中追加一项。保留文件后面的开发路由和兜底路由。不要把正式模块放进 `if (import.meta.env.DEV)`。

```ts
export const routes: RouteRecordRaw[] = [
  { path: '/', component: () => import('@/views/PortalPage.vue'), meta: { title: 'JSJ 工作台' } },
  { path: '/theme', component: () => import('@/views/theme/index.vue'), meta: { title } },
  opsRoute,
]
```

运行 `npm run dev`，按终端给出的地址打开 `/ops`。如需首页入口，在 [PortalPage.vue](../../src/views/PortalPage.vue) 的常规入口列表中加入指向 `/ops` 的链接。部署时让服务器将前端 History 路径回退到 `index.html`。

| 操作                                 | 预期结果                                           |
| ------------------------------------ | -------------------------------------------------- |
| 访问 `/ops`                          | 地址变为 `/ops/overview`，概览标签固定             |
| 打开设备列表，输入“水泵”，再进入详情 | 详情有独立标签，菜单仍高亮设备列表                 |
| 返回列表                             | “水泵”仍在，刷新该标签后清空                       |
| 打开齿轮，切换到工业布局             | 标题居中，左右各两个不同入口，首次使用深色工业蓝   |
| 检查偏好抽屉                         | 只显示授权且适用的设置，没有背景编辑或高级导入导出 |
| 回到侧边导航                         | 恢复原主题和该模式的偏好                           |

如果不需要外壳文件，可直接把父路由的 `component` 改为 `() => import('@/layouts/BasicLayout.vue')`，在同一条路由上设置 `props: { config, preferences }`。两个对象需要在路由文件中定义或导入。省略 `props` 时使用默认侧边导航并关闭布局设置。

继续阅读 [后台菜单与缓存](./menus.md) 或 [限制可编辑字段](./preferences.md#偏好设置权限)。
