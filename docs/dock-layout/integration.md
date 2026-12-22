---
title: DockLayout 菜单、副屏与默认布局
description: 使用公开 API 定制标题栏菜单、打开空白或预设副屏，导出 JSON 作为项目默认值并由业务保存。
---

<script setup>
import DockExample from '../.vitepress/components/DockExample.vue'
</script>

# 菜单、副屏与默认布局

已经有自己的工具栏、窗口入口或保存接口时，可以只使用工作台的布局能力。从下表选择要试的操作。每个示例的「查看代码」都展示实际运行的 Vue 文件。

| 想完成的操作                         | 从这里开始                                                                   |
| ------------------------------------ | ---------------------------------------------------------------------------- |
| 右键只显示几条命令，或用业务按钮操作 | [配置标题菜单](#配置标题菜单) · [菜单与 API 对照表](./api.md#菜单命令对照表) |
| 让主屏显示曲线、副屏显示设备树和属性 | [配置主屏和副屏](#配置主屏和副屏)                                            |
| 通过按钮新开一个空白浏览器窗口       | [用 API 开副屏](#用-api-开副屏)                                              |
| 把拖好的布局作为项目默认值           | [替换默认文件](#替换默认文件)                                                |
| 让业务负责保存和读取                 | [获取和应用 JSON](#获取和应用-json)                                          |

## 配置标题菜单

工作台默认保留浏览器的右键行为。需要完整菜单时，在 `<DockLayout>` 上添加 `context-menu`。如果只需要部分操作，就按显示顺序传数组。

1. 右键「实时曲线」，点「联动组」的 B。右上角显示 B 组。再选「查看历史趋势」，切换到历史标签。这条命令来自示例自己的 `onSelect`。
2. 在「历史趋势」上右键。这个组件单独配置了 `contextMenu: false`，因此没有工作台菜单。
3. 点「关闭标题菜单」，再点「切换曲线联动组」「右侧拆分」。这两个按钮直接调用 [`setChannel`](./api.md#方法-setChannel) 和 [`splitTab`](./api.md#方法-splitTab)，菜单关闭后仍然可用。

<DockExample demo="menu" title="精简右键菜单，用业务按钮控制面板" :height="440">

::: code-group

<<< @/.vitepress/dock-preview/MenuDesk.vue [MenuDesk.vue]

:::

</DockExample>

菜单配置同时控制右键和标题右侧的「…」。`toolbar` 控制顶部工具栏，`library` 控制左侧组件抽屉。它们可以分别关闭。需要禁止用户移动、关闭某个组件时，另行设置 `draggable`、`closable` 等[面板权限](./api.md#面板配置)。

路由注册也可以单独配置。下面的页面只提供刷新和关闭。

```ts
{
  path: '/devices',
  component: () => import('@/views/layout-demo/DevicePage.vue'),
  meta: {
    title: '设备列表',
    dock: { id: 'devices', contextMenu: ['refresh', 'close'] },
  },
}
```

## 配置主屏和副屏

`workspace` 的第一个参数是主屏分区，第二个参数是副屏配置列表。每个副屏的 `root` 都能使用 `group` 和 `split`，也可以省略 `root` 留出空白工作区。

1. 点击「单独运行」，允许本站打开弹窗。主屏启动时只有实时曲线。点击「打开设备副屏」，副屏左边是设备树，右边是设备属性。
2. 再点「定位设备副屏」，会聚焦同一个浏览器窗口。点「新建副屏并放入曲线」，可以看到默认只允许同时打开一个副屏。
3. 点「收回设备副屏」，观察分区回到主屏。再次新建副屏，曲线会铺满新窗口，主屏原曲线保留。
4. 在副屏中关闭最后一个组件，浏览器仍然打开。点「在副屏打开曲线」，曲线会回到这个窗口。这个按钮由 [`#empty` 插槽](./api.md#插槽-empty) 提供。点「重置示例」恢复原配置。

<DockExample demo="screens" title="主屏看曲线，副屏查设备" :height="460">

::: code-group

<<< @/.vitepress/dock-preview/ScreenDesk.vue [ScreenDesk.vue]

:::

</DockExample>

默认上限为 1，主屏不计入上限。允许两个副屏可写 `:max-windows="2"`，禁止新开写 `:max-windows="0"`。预设数量可以大于上限，只有实际打开的副屏占名额。既有窗口不会因为调低上限而被关闭。[试试两个副屏间来回拖动](./drag.md#独立窗口之间来回拖拽)。

## 用 API 开副屏

这个例子只注册了一张巡检清单。工作台保留默认的单副屏上限，工具栏里的 `WindowActions.vue` 通过 [useDockLayout](./api.md#组合式函数-useDockLayout) 获取 `DockApi`。

1. 勾选「检查水泵压力」，点「打开空白副屏」。新窗口没有面板，主屏的清单保持原样。
2. 点「清单移入副屏」。空白副屏会铺满清单，已勾选的任务仍然保留。
3. 点「清单移回主屏」，观察空副屏仍然打开。再移入一次，点「收回副屏」，清单回到主屏，副屏关闭。

<DockExample demo="window-api" title="用三个操作打开空白副屏、移动和收回清单" :height="324" :min-width="780">

::: code-group

<<< @/.vitepress/dock-preview/quick/WindowApiDesk.vue [WindowApiDesk.vue]

<<< @/.vitepress/dock-preview/quick/WindowActions.vue [WindowActions.vue]

<<< @/.vitepress/dock-preview/quick/TaskChecklist.vue [TaskChecklist.vue]

:::

</DockExample>

将三个文件放在同一目录。`WindowApiDesk.vue` 挂载工作台和工具栏，`WindowActions.vue` 只负责窗口操作，`TaskChecklist.vue` 与[基础用法](../dock-layout.md#基础用法)共用，业务组件无须处理窗口切换。

| 想实现的行为           | 调用方式                                                                                                 |
| ---------------------- | -------------------------------------------------------------------------------------------------------- |
| 只开一个空白副屏       | [`openWindow()`](./api.md#方法-openWindow) 返回窗口 ID                                                   |
| 打开或定位预设副屏     | [`openWindow('monitor')`](#配置主屏和副屏)，传入 `workspace` 中的窗口 ID                                 |
| 在副屏新建一份组件     | [`openInWindow('trend', id)`](./api.md#方法-openInWindow)，根据[实例范围](./api.md#实例范围)决定是否复用 |
| 移入已有实例并保留状态 | [`moveToWindow('tasks', id)`](./api.md#方法-moveToWindow)                                                |
| 把实例弹到新窗口       | [`popout('tasks')`](./api.md#方法-popout)，可一步完成打开和移入                                          |
| 将实例移回主屏         | [`moveToMain('tasks')`](./api.md#方法-moveToMain)，保留空副屏                                            |
| 收回副屏及其中内容     | [`recallWindow(id)`](./api.md#方法-recallWindow)                                                         |
| 删除副屏及其中内容     | [`closeWindow(id)`](./api.md#方法-closeWindow)，执行关闭检查                                             |

在点击处理函数中同步调用开窗方法。浏览器可能拦截页面加载时或等待请求后发起的弹窗。被拦截、超出上限或配置无效时返回 `undefined`，原布局保留。

::: details 从父页面直接开窗并指定内容

下面沿用上方 `ScreenDesk.vue` 的注册表和 `ref="desk"`。主屏已有一份 `trend`，副屏实例使用不同的 `id`。再次传相同的窗口 ID 会定位旧窗口。

```ts
import { ref } from 'vue'
import { group, type DockApi } from '@/components/DockLayout'

const desk = ref<DockApi>()

function createOnDemand() {
  return desk.value?.openWindow({
    id: 'curve-screen',
    title: '曲线副屏',
    root: group({ id: 'second-trend', type: 'trend' }),
  })
}
```

用 [`getWindows()`](./api.md#方法-getWindows) 查看已配置和已打开的窗口。收回和关闭都会移除本次布局中的副屏记录。恢复默认布局可重新取得预设。

:::

## 替换默认文件

拖拽布局实验室的真实入口是 [src/views/dock-lab/index.vue](../../src/views/dock-lab/index.vue)，默认文件是 [src/views/dock-lab/default-layout.json](../../src/views/dock-lab/default-layout.json)。业务项目可以把文件放在自己的页面旁边。

1. 在开发环境打开 `/dock`，调整标签、停靠比例、悬浮位置和副屏，选择「布局方案 → 导出 JSON」。
2. 将下载的单份布局替换到上述文件。检查页面的 `panels` 和 `meta.dock` 已注册文件中每个 `type`。导出文件不包含组件代码。
3. 当前用户有存档时，先选择「布局方案 → 恢复默认布局」。要始终从项目文件启动，使用下方示例中的 `:storage="false"`。
4. 导出时如果打开了副屏，重新加载会保留副屏分区。点击「副屏 → 打开…」或用 `openWindow(id)` 重新打开。浏览器句柄不会写入文件。

```vue
<script setup lang="ts">
import { DockLayout } from '@/components/DockLayout'
import initial from './default-layout.json?raw'
import { panels } from './panels'
</script>

<template>
  <DockLayout
    style="height: 100vh"
    :panels="panels"
    :initial-layout="initial"
    :storage="false"
    center-id="trend"
    context-menu
  />
</template>
```

`?raw` 让 Vite 按文本打包 JSON 文件。直接传 `workspace(...)` 返回的对象也可以。运行时选择「导入 JSON」只应用到当前工作台。开启自动保存时还会更新当前用户存档，项目源文件仍由开发者维护。

## 获取和应用 JSON

1. 切换到「历史趋势」或拖动分隔线。点「获取当前 JSON」，文本框显示这份布局。
2. 点「恢复项目默认」，文本框保持不变。再点「应用 JSON」，刚才调整的标签或比例会恢复。
3. 把文本框改成 `{}` 再应用，原布局保留。重新获取即可覆盖无效文本。

<DockExample demo="json" title="读写与实验室共用的默认布局" :height="660">

::: code-group

<<< @/.vitepress/dock-preview/JsonDesk.vue [JsonDesk.vue]

<<< @/../src/views/dock-lab/default-layout.json [default-layout.json]

<<< @/../src/views/dock-lab/panels.ts [panels.ts]

:::

</DockExample>

业务自己保存时，只需从 [`getLayoutJSON()`](./api.md#方法-getLayoutJSON) 取字符串，或从 [`getLayout()`](./api.md#方法-getLayout) 取独立对象。下面的 `save` 和 `read` 是业务传入的读写函数，可分别替换成自己的请求。

```ts
import type { DockApi } from '@/components/DockLayout'

async function saveCurrent(desk: DockApi, save: (body: string) => Promise<void>) {
  await save(desk.getLayoutJSON())
}

async function restoreCurrent(desk: DockApi, read: () => Promise<string | null>) {
  const json = await read()
  if (json === null) return false
  return desk.loadLayout(json)
}
```

如果接口在挂载前已经返回，可以直接把返回值作为 `initial-layout`。已挂载后切换方案用 [`loadLayout`](./api.md#方法-loadLayout)，避免替换用户正在操作的布局。启动时需要等待异步存档的页面可监听 `@ready`。需要把多份命名方案一并保存时，再使用 [DockStorage](./api.md#存储接口)。
