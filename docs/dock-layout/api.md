---
title: DockLayout 组件 API
pageClass: dock-reference
description: 从组件属性、面板选项、联动上下文到工作台方法，按名称和用途查询调用参数、返回值、默认值与示例。
---

<script setup>
import DockApiFinder from '../.vitepress/components/DockApiFinder.vue'
</script>

# DockLayout 组件 API

[基础用法](../dock-layout.md#基础用法) · [拖拽示例](./drag.md) · [面板联动](./linkage.md) · [菜单与副屏](./integration.md) · [导入和导出 JSON](./integration.md#获取和应用-json)

<DockApiFinder />

## 组件属性 {#属性}

| 属性                   | 说明                                                                    | 类型                       | 默认值         |
| ---------------------- | ----------------------------------------------------------------------- | -------------------------- | -------------- |
| `panels`               | [注册面板](#面板配置)，同 ID 时优先于路由                               | `DockPanel[]`              | `[]`           |
| `initial-layout`       | [初始布局](#创建布局)或 JSON 文本，优先读取已有存档                     | `DockState \| string`      | `workspace()`  |
| `auto-register-routes` | 自动注册带 [meta.dock](../dock-layout.md#在路由里注册) 的路由           | `boolean`                  | `false`        |
| `toolbar`              | 显示主屏工具栏及其插槽                                                  | `boolean`                  | `true`         |
| `library`              | 显示各屏左侧的组件抽屉                                                  | `boolean`                  | `true`         |
| `context-menu`         | [标题右键菜单](#自定义菜单)，传 `true` 启用全部内置命令                 | `DockMenuConfig`           | `false`        |
| `link-channels`        | [联动组](#面板上下文)菜单中的名称和顺序                                 | `readonly string[]`        | A、B、C、D     |
| `max-windows`          | 可同时打开的[副屏](#独立窗口)数量，`0` 禁止新开                         | `number`                   | `1`            |
| `center-id`            | 中心实例 ID，提供后显示[模式切换](../dock-layout.md#自由布局和固定中心) | `string`                   | —              |
| `fixed-center`         | 初始固定中心，需配置 `center-id`                                        | `boolean`                  | 沿用布局       |
| `storage`              | [存储适配器](#存储接口)，传 `false` 关闭内置存档和命名方案              | `DockStorage \| false`     | `localStorage` |
| `storage-key`          | 布局存储键，同页多个工作台请分别指定                                    | `string`                   | 当前路径       |
| `user-id`              | 按用户隔离布局和方案                                                    | `string`                   | `''`           |
| `auto-save`            | 布局变化后自动保存到配置的存储                                          | `boolean`                  | `false`        |
| `before-close`         | 每个实例的[关闭检查](#关闭检查)，在面板自身检查之后执行                 | `DockPanel['beforeClose']` | —              |

模板使用 `initial-layout`，在 TS 中用 `DockProps.initialLayout`。组件、函数和类型统一从 `@/components/DockLayout` 引入。

### 插槽

| 插槽     | 渲染位置                 | 用法                                                                                 |
| -------- | ------------------------ | ------------------------------------------------------------------------------------ |
| `brand`  | 工具栏左侧               | 放页面名称、业务图标                                                                 |
| `tools`  | 工具栏右侧，默认按钮之后 | [添加业务按钮](../dock-layout.md#业务接口)                                           |
| `status` | 主工作台底部             | 显示业务状态、连接信息                                                               |
| `empty`  | 主屏或副屏没有停靠分区时 | 接收 `{ windowId, locked }`，可[给当前窗口添加组件](./integration.md#配置主屏和副屏) |

关闭 `toolbar` 后仍可使用 `status` 和 `empty`。`empty` 的 `windowId` 在主屏为空字符串，在副屏为窗口 ID。`locked` 表示当前是否禁止编辑。仅有悬浮窗时，空状态会显示在浮窗后面。

```vue
<template #empty="{ windowId, locked }">
  <button
    type="button"
    :disabled="locked"
    @click="desk?.openInWindow('trend', windowId)"
  >
    {{ windowId ? '在副屏打开曲线' : '在主屏打开曲线' }}
  </button>
</template>
```

### 事件

| 事件     | 触发时机                                                 | 回调参数           |
| -------- | -------------------------------------------------------- | ------------------ |
| `ready`  | 默认布局或存档加载完成。切换用户或存储键重新加载时也触发 | `state: DockState` |
| `change` | 布局变化时发送独立快照。拖动调整大小时可能连续触发       | `state: DockState` |

## 布局与实例

### 创建布局

```ts
import { group, split, workspace } from '@/components/DockLayout'

const main = split(group('tree'), group('trend', 'history'), 'x', 0.3)
const initial = workspace(main, [{ id: 'second', root: group('info') }])
```

| 函数                         | 说明                                                              | 返回值      |
| ---------------------------- | ----------------------------------------------------------------- | ----------- |
| `group(...items)`            | 用注册 ID 或 [DockTab](#标签实例) 创建标签组，首项激活            | `Group`     |
| `split(a, b, axis, ratio?)`  | 组合两个 `DockNode`。`'x'` 左右，`'y'` 上下。第一块占比默认 `0.5` | `DockNode`  |
| `workspace(root?, screens?)` | 传主屏分区和[副屏配置](#窗口配置)数组。空调用得到空白工作区       | `DockState` |

`DockNode` 可以是标签组 `Group` 或分区 `Split`。把返回的 `DockState` 传给 `initial-layout`。副屏需要通过按钮或 [openWindow](#方法-openWindow) 打开。[试用主副屏配置](./integration.md#配置主屏和副屏)

### 面板配置

手动注册时，`panels` 接收 `DockPanel[]`。前三项必填。通过[路由注册](../dock-layout.md#在路由里注册)时，`meta.dock` 可传 `true` 或 `DockOptions`，标题、图标、组件分别来自 `meta.title`、`meta.icon` 和默认视图。

| 面板选项       | 说明                                                                   | 类型                                 | 默认值             |
| -------------- | ---------------------------------------------------------------------- | ------------------------------------ | ------------------ |
| `id`           | 唯一的注册 ID。路由默认取名称或路径                                    | `string`                             | 必填               |
| `title`        | 抽屉和标签的默认名称                                                   | `string`                             | 必填               |
| `component`    | Vue 组件或返回组件模块的加载函数                                       | `Component` 或异步函数               | 必填               |
| `icon`         | [离线图标名](../icons.md)                                              | `IconValue`                          | `ion:cube-outline` |
| `enabled`      | 是否注册。传 `false` 也能移除同 ID 的路由面板                          | `boolean`                            | `true`             |
| `group`        | 抽屉分组名                                                             | `string`                             | 组件               |
| `order`        | 抽屉排序，小的在前                                                     | `number`                             | `0`                |
| `props`        | 静态属性。优先级低于实例 `params`，高于路由静态属性                    | `Record<string, unknown>`            | —                  |
| `instanceMode` | [允许创建的实例数](#实例范围)                                          | `'window' \| 'global' \| 'multiple'` | `'window'`         |
| `multiple`     | 旧写法。`true` 对应多开，`false` 对应全局单例。优先使用 `instanceMode` | `boolean`                            | 未设置             |
| `contextMenu`  | 覆盖本面板的[标题菜单](#自定义菜单)                                    | `DockMenuConfig`                     | 继承工作台         |
| `defaultMode`  | 通过 `open` 新建时停靠或悬浮                                           | `'dock' \| 'float'`                  | `'dock'`           |
| `position`     | 程序停靠时的方向，居中合并为标签                                       | `Position`                           | `'center'`         |
| `width`        | 初始浮窗宽度，显式设置也用于左右停靠占比                               | `number`                             | 460 px             |
| `height`       | 初始浮窗高度，显式设置也用于上下停靠占比                               | `number`                             | 320 px             |
| `minWidth`     | 最小宽度，同组取最大要求                                               | `number`                             | 150 px             |
| `minHeight`    | 最小高度，同组取最大要求                                               | `number`                             | 100 px             |
| `closable`     | 允许关闭                                                               | `boolean`                            | `true`             |
| `draggable`    | 允许拖动和改变位置                                                     | `boolean`                            | `true`             |
| `floatable`    | 允许悬浮和移入独立窗口                                                 | `boolean`                            | `true`             |
| `resizable`    | 允许手动调整大小                                                       | `boolean`                            | `true`             |
| `maximizable`  | 允许最大化                                                             | `boolean`                            | `true`             |
| `keepAlive`    | 隐藏时保留已挂载的组件，关闭时卸载                                     | `boolean`                            | `true`             |
| `beforeClose`  | [关闭前检查](#关闭检查)，仅限手动注册                                  | `DockPanel['beforeClose']`           | —                  |

`Edge` 可取 `'left'`、`'right'`、`'top'`、`'bottom'`。`Position` 在四个方向之外还可取 `'center'`。

### 关闭检查

`closable: false` 会禁止关闭。要根据业务状态判断，使用 `beforeClose(tab)`。它接收 `DockTab`，返回 `boolean` 或 `Promise<boolean>`，返回 `false` 拒绝关闭。整组关闭会逐个检查。

```ts
import type { DockPanel } from '@/components/DockLayout'

const beforeClose: DockPanel['beforeClose'] = (tab) => {
  if (tab.type !== 'editor') return true
  return window.confirm('确认关闭编辑器？')
}
```

### 标签实例

`group('tree')` 是 `group({ id: 'tree', type: 'tree' })` 的简写。同一组件需要在一个窗口中放两份时，注册时设置 `instanceMode: 'multiple'`，每份实例使用不同的 `id`。

```ts
const readers = group(
  { id: 'inlet', type: 'reader', title: '入口', params: { point: 1 } },
  { id: 'outlet', type: 'reader', title: '出口', params: { point: 2 }, channel: 'B' },
)
```

| 实例字段  | 说明                                      | 类型                      | 默认值   |
| --------- | ----------------------------------------- | ------------------------- | -------- |
| `id`      | 标签的唯一标识，用于定位、移动、关闭      | `string`                  | 必填     |
| `type`    | 对应 `DockPanel.id`，决定渲染哪个组件     | `string`                  | 必填     |
| `title`   | 当前实例的标题                            | `string`                  | 注册标题 |
| `params`  | 传给组件的实例属性，需可序列化            | `Record<string, unknown>` | —        |
| `pinned`  | 固定标签，禁止关闭和移动                  | `boolean`                 | `false`  |
| `channel` | 当前[联动组](#面板上下文)，可在运行时切换 | `string`                  | `'A'`    |

### 实例范围

手动注册和路由的 `meta.dock` 都可设置 `instanceMode`。

| 范围             | 在同一个窗口再次打开         | 其他窗口已有该组件                              |
| ---------------- | ---------------------------- | ----------------------------------------------- |
| `window`（默认） | 定位已打开的实例             | 创建新实例，想保留原状态可点「移入」            |
| `global`         | 定位全工作台唯一的实例       | 勾选框禁用，可点「移入」。`open` 会定位已有实例 |
| `multiple`       | 点加号或调用 `open` 继续添加 | 每次添加都创建新实例                            |

主副屏的同类组件有相同的 `type` 和不同的 `id`。如果目标窗口已有同类的窗口单例，移入、跨窗拖拽和整组收回会停止，两边的内容都保留。

::: details 三种范围的注册示例

```ts
const panels: DockPanel[] = [
  { id: 'tree', title: '设备树', component: DeviceTree, instanceMode: 'window' },
  { id: 'settings', title: '系统设置', component: Settings, instanceMode: 'global' },
  { id: 'trend', title: '历史趋势', component: Trend, instanceMode: 'multiple' },
]
```

:::

## 工作台方法

父页面绑定 `<DockLayout ref="desk" :panels="panels" />`，通过 `desk.value` 调用方法。工作台内的子组件在 `setup` 中调用 `useDockLayout()`，自定义菜单则直接使用 `onSelect` 的第二个参数。三个入口都提供 `DockApi`。

```ts
import { ref } from 'vue'
import type { DockApi } from '@/components/DockLayout'

const desk = ref<DockApi>()

function showTrend() {
  const id = desk.value?.open('trend')
  if (id) desk.value?.setChannel(id, 'B')
}
```

**参数约定**　`type` 是注册 ID。`open` 返回实例 ID，保存它供后续的 `id`、`target` 使用。`host` 是副屏 ID，空字符串代表主屏。ID、标题和组名都用字符串，`?` 表示参数可省略。

### 打开与移动

| 方法                                        | 说明                                                                              | 返回值                         |
| ------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------ |
| `open(type, params?, label?, destination?)` | 按[实例范围](#实例范围)打开，返回实例 ID。已有单例时定位并保留原参数              | `string \| undefined`          |
| `activate(id)`                              | 切到指定标签，也可恢复最小化的组合或显示自动隐藏的面板                            | `void`                         |
| `refresh(id)`                               | 卸载并重新挂载该组件，实例 ID 不变                                                | `void`                         |
| `getPanelInfo(id)`                          | 读取实例和所属组、窗口及[菜单状态](#菜单上下文)的副本                             | `DockMenuContext \| undefined` |
| `setTitle(id, title)`                       | 修改实例标题                                                                      | `void`                         |
| `setPinned(id, value)`                      | 传 `true` 固定标签，`false` 解除固定                                              | `void`                         |
| `setChannel(id, channel)`                   | 切换[联动组](./linkage.md#运行时换组)，忽略空白组名                               | `void`                         |
| `allowed(id, action)`                       | 检查锁定、固定和面板权限。操作可选 `move`、`float`、`close`、`resize`、`maximize` | `boolean`                      |

`open` 的 `params` 是传给组件的 `Record<string, unknown>`，`label` 覆盖标题。只传前三项时，按面板的 `defaultMode` 和 `position` 放置。传入目标窗口时使用抽屉的选位方式。

```ts
// 在主屏打开带参数和标题的面板
const id = desk.value?.open('trend', { point: 1 }, '入口曲线')
// 在已打开的副屏中悬浮显示
desk.value?.open('trend', { point: 2 }, '出口曲线', { host: 'second', mode: 'float' })
```

### 停靠与分组

`side` 传 `'left'`、`'right'`、`'top'` 或 `'bottom'`。`dock` 额外支持 `'center'`。要让用户选择位置用 `setMode`，要直接确定位置用 `dock`。

| 方法                      | 说明                                                                            | 返回值 |
| ------------------------- | ------------------------------------------------------------------------------- | ------ |
| `setMode(id, mode)`       | `'dock'` 允许[拖拽停靠](./drag.md#停靠)，空屏直接铺满。`'float'` 切换为自由悬浮 | `void` |
| `dock(id, side, target?)` | 相对目标停靠，省略目标时相对主屏。`'center'` 合并为标签                         | `void` |
| `dockToEdge(id, side)`    | 整体停靠到当前屏的指定边缘                                                      | `void` |
| `merge(id, target)`       | 将来源[合并为目标组的标签](./drag.md#组合标签)                                  | `void` |
| `splitTab(id, side)`      | 从多标签组中[拆分一个标签](./drag.md#拆分标签)，相对原组分屏                    | `void` |
| `equalize(id?)`           | 均分可调整的分区。传入 `Split.id` 时只均分该分区                                | `void` |

### 悬浮与收起

| 方法                        | 说明                                                            | 返回值 |
| --------------------------- | --------------------------------------------------------------- | ------ |
| `float(id, host?)`          | [自由悬浮](./drag.md#悬浮)，默认留在当前屏，可指定目标窗口      | `void` |
| `floatGroup(id)`            | [整组悬浮](./drag.md#组合和拆分浮窗)，传组 ID 或组内任一标签 ID | `void` |
| `setAlwaysOnTop(id, value)` | 传 `true` 置顶页内浮窗，`false` 取消置顶                        | `void` |
| `maximize(id)`              | 切换最大化与还原                                                | `void` |
| `unmaximize()`              | 退出当前最大化状态                                              | `void` |
| `minimize(id)`              | 收起到底部栏                                                    | `void` |
| `autoHide(id, edge)`        | 自动隐藏到指定边缘，`edge` 取四个方向之一                       | `void` |
| `park(id, edge)`            | 统一收起。四边对应自动隐藏，`'bottom-bar'` 对应最小化           | `void` |
| `restore(id)`               | 重新停靠或恢复收起的面板。最小化前为浮窗时恢复为浮窗            | `void` |

### 关闭面板

关闭会执行权限和[关闭检查](#关闭检查)。只有实际关闭成功才返回 `true`。删空副屏后窗口仍然保留。

| 方法                 | 说明                                                         | 返回值             |
| -------------------- | ------------------------------------------------------------ | ------------------ |
| `close(id, others?)` | 默认关闭指定实例。传 `true` 等同于 `closeOthers(id)`         | `Promise<boolean>` |
| `closeOthers(id)`    | 关闭同组其他标签，跳过受保护的标签                           | `Promise<boolean>` |
| `closeGroup(id)`     | 关闭整组，传组内任一标签 ID 即可。任一项不允许关闭则保留整组 | `Promise<boolean>` |

### 独立窗口

默认允许同时打开 1 个副屏。请在用户点击时调用打开方法。超出 `max-windows`、浏览器拦截弹窗或配置无效时，打开方法返回 `undefined`。[主副屏示例](./integration.md#配置主屏和副屏) · [打开空白副屏](./integration.md#用-api-开副屏) · [跨窗口拖动](./drag.md#独立窗口之间来回拖拽)

```ts
// 以下三种选一种，放在按钮的点击回调中
desk.value?.openWindow() // 新建空白副屏
desk.value?.openWindow('second') // 打开预设副屏
desk.value?.openWindow({ root: group('info') }) // 新建并放入组件
```

| 方法                              | 说明                                                                                                                             | 返回值                |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| `openWindow(options?)`            | 打开独立窗口。传副屏 ID 时复用已有配置，未知 ID 返回 `undefined`。传[配置对象](#窗口配置)新建，已有同 ID 时复用。成功返回窗口 ID | `string \| undefined` |
| `canOpenWindow(id?)`              | 省略 ID 检查能否新建。指定 ID 检查能否打开或定位预设副屏，不检测浏览器弹窗授权                                                   | `boolean`             |
| `getWindows()`                    | 列出副屏、打开状态 `open` 和各屏的实例 ID 列表 `panelIds`                                                                        | `DockWindowInfo[]`    |
| `popout(id)`                      | 把实例弹到独立窗口。传浮窗 ID 可弹出整个组合。返回窗口 ID                                                                        | `string \| undefined` |
| `popoutGroup(id)`                 | 弹出整个标签组，传组内任一标签 ID 即可。返回窗口 ID                                                                              | `string \| undefined` |
| `openInWindow(type, host, mode?)` | 在已打开的目标屏添加组件，返回实例 ID。默认 `'dock'`，可选 `'float'`                                                             | `string \| undefined` |
| `moveToWindow(id, host, mode?)`   | 将已有实例移入目标屏并保留状态。默认 `'dock'`，可选 `'float'`                                                                    | `void`                |
| `moveToMain(id, side?)`           | 从副屏移回主屏边缘，默认靠右                                                                                                     | `void`                |
| `recallWindow(id)`                | 收回整个副屏，将内容带回主屏。实例冲突时返回 `false`，两边不变                                                                   | `boolean`             |
| `closeWindow(id)`                 | 通过关闭检查后删除副屏及其中内容。只删组件用 `close`                                                                             | `Promise<boolean>`    |

`openInWindow` 和 `moveToWindow` 使用抽屉的选位规则。`'dock'` 在空屏直接铺满，已有停靠分区时先居中等待拖动。`host` 传 `''` 指向主屏。

#### 窗口配置

`DockWindowOptions` 同时用于 `workspace(root, screens)` 和 `openWindow(options)`。各字段均可省略。

| 窗口选项  | 说明                                     | 类型       | 默认值     |
| --------- | ---------------------------------------- | ---------- | ---------- |
| `id`      | 窗口 ID，可用 `getWindows` 查询          | `string`   | 自动生成   |
| `title`   | 副屏浏览器标题                           | `string`   | 随组件变化 |
| `width`   | 请求的初始宽度，实际尺寸以浏览器为准     | `number`   | 900 px     |
| `height`  | 请求的初始高度                           | `number`   | 600 px     |
| `root`    | 副屏停靠树，使用 `group` 或 `split` 创建 | `DockNode` | 空白       |
| `windows` | 副屏中的页内浮窗，自动填入 `host`        | `Frame[]`  | `[]`       |

::: details 如何在副屏内设置初始浮窗？

```ts
import { group, workspace } from '@/components/DockLayout'

const initial = workspace(group('tree'), [
  {
    id: 'second',
    root: group('trend'),
    windows: [{ id: 'info-float', tree: group('info'), x: 32, y: 40, w: 400, h: 280 }],
  },
])
```

`Frame` 的 `x`、`y`、`w`、`h` 单位都是 px。`tree` 支持组或分屏。设置 `dockable: true` 让用户拖动选择停靠位置，设置 `top: true` 在本屏置顶。

:::

### 布局与方案

业务自己存一份布局时，设置 `:storage="false"`，直接保存 `getLayoutJSON()` 的返回值。下次启动传给 `initial-layout`，工作台已挂载时调用 `loadLayout`。[替换项目默认文件](./integration.md#替换默认文件) · [试用 JSON 导入导出](./integration.md#获取和应用-json)

| 方法                     | 说明                                                               | 返回值                               |
| ------------------------ | ------------------------------------------------------------------ | ------------------------------------ |
| `getLayout()`            | 获取布局对象快照，修改副本不影响工作台                             | `DockState`                          |
| `getLayoutJSON(pretty?)` | 导出当前布局 JSON，传 `true` 使用与导出文件相同的缩进              | `string`                             |
| `loadLayout(raw)`        | 导入 `DockState` 或 JSON 文本，校验或关闭检查未通过时保留原状态    | `Promise<boolean>`                   |
| `resetLayout()`          | 恢复 `initial-layout`，保留命名方案                                | `Promise<boolean>`                   |
| `getPlans()`             | 获取内置命名方案副本，`layout` 是单份布局 JSON                     | `{ name: string, layout: string }[]` |
| `saveLayout(name?)`      | 写入[内置存储](#存储接口)，非空名称会创建或覆盖同名方案            | `Promise<void>`                      |
| `removePlan(name)`       | 删除指定命名方案并触发保存                                         | `void`                               |
| `setFixed(fixed)`        | 传 `true` 固定中心、`false` 解除。需要 `center-id`，实例冲突时不变 | `void`                               |

### 状态与历史

| 方法               | 说明                                 | 返回值                          |
| ------------------ | ------------------------------------ | ------------------------------- |
| `isReady()`        | 布局和存档是否已加载完成             | `boolean`                       |
| `isLocked()`       | 工作台是否锁定。未就绪时也视为锁定   | `boolean`                       |
| `setLocked(value)` | 传 `true` 锁定编辑，`false` 解锁     | `void`                          |
| `toggleLock()`     | 切换工作台锁定状态                   | `void`                          |
| `canUndo()`        | 当前能否撤销                         | `boolean`                       |
| `undo()`           | 撤销上一步，无记录时返回 `undefined` | `Promise<boolean> \| undefined` |
| `canRedo()`        | 当前能否重做                         | `boolean`                       |
| `redo()`           | 重做上一步，无记录时返回 `undefined` | `Promise<boolean> \| undefined` |

::: details 旧版控制器迁移

使用 `getLayout()` 读取布局。原先通过 `popouts.targets.keys()` 读取的窗口 ID，改用 `getWindows()` 过滤已打开的窗口。

```ts
const ids = desk.value
  ?.getWindows()
  .filter((item) => item.open)
  .map((item) => item.id)
```

:::

## 标题菜单

### 菜单命令对照表

`context-menu` 默认关闭。传 `true` 使用全部内置命令，传数组选择并排序。多标签组才显示拆分，页内浮窗才显示置顶。没有可用菜单时隐藏「…」并保留浏览器右键。关闭菜单仍可调用下表的方法。[试用不同菜单](./integration.md#配置标题菜单)

| 菜单键        | 对应操作                 | 直接调用                                           |
| ------------- | ------------------------ | -------------------------------------------------- |
| `refresh`     | 刷新组件                 | [`refresh(id)`](#方法-refresh)                     |
| `moveToMain`  | 移回主工作台             | [`moveToMain(id)`](#方法-moveToMain)               |
| `popoutGroup` | 整组在独立窗口打开       | [`popoutGroup(id)`](#方法-popoutGroup)             |
| `popout`      | 在独立窗口打开或弹出组合 | [`popout(id)`](#方法-popout)                       |
| `pin`         | 固定或解除固定           | [`setPinned(id, true)`](#方法-setPinned)           |
| `channel`     | 切换联动组               | [`setChannel(id, 'B')`](#方法-setChannel)          |
| `alwaysOnTop` | 窗口置顶或取消置顶       | [`setAlwaysOnTop(id, true)`](#方法-setAlwaysOnTop) |
| `restore`     | 重新停靠                 | [`restore(id)`](#方法-restore)                     |
| `float`       | 独立悬浮或窗口内悬浮     | [`float(id)`](#方法-float)                         |
| `floatGroup`  | 整组悬浮                 | [`floatGroup(id)`](#方法-floatGroup)               |
| `maximize`    | 最大化或还原             | [`maximize(id)`](#方法-maximize)                   |
| `minimize`    | 最小化                   | [`minimize(id)`](#方法-minimize)                   |
| `dock`        | 整体停靠或窗口内停靠     | [`dockToEdge(id, 'right')`](#方法-dockToEdge)      |
| `split`       | 拆分标签                 | [`splitTab(id, 'bottom')`](#方法-splitTab)         |
| `autoHide`    | 自动隐藏                 | [`autoHide(id, 'left')`](#方法-autoHide)           |
| `closeOthers` | 关闭组内其他标签         | [`closeOthers(id)`](#方法-closeOthers)             |
| `closeGroup`  | 关闭整组                 | [`closeGroup(id)`](#方法-closeGroup)               |
| `close`       | 关闭                     | [`close(id)`](#方法-close)                         |

### 自定义菜单

`DockMenuConfig` 数组可以混排内置命令 `DockMenuKey` 和自定义项 `DockMenuAction`。工作台用 `:context-menu="menu"`，单个面板用 `contextMenu: menu`。

```ts
import type { DockMenuConfig } from '@/components/DockLayout'

const menu: DockMenuConfig = [
  'refresh',
  {
    label: '移到下方',
    visible: ({ grouped }) => grouped,
    disabled: ({ locked, tab }) => locked || !!tab?.pinned,
    onSelect: ({ id }, api) => api.splitTab(id, 'bottom'),
  },
  'close',
]
```

| 自定义项    | 说明                             | 类型                                              |
| ----------- | -------------------------------- | ------------------------------------------------- |
| `label`     | 菜单文字                         | `string`                                          |
| `visible?`  | 返回 `false` 时隐藏              | `(ctx: DockMenuContext) => boolean`               |
| `disabled?` | 禁用但仍显示，也可以直接传布尔值 | `boolean \| ((ctx: DockMenuContext) => boolean)`  |
| `onSelect`  | 点击时执行，可返回 Promise       | `(ctx: DockMenuContext, api: DockApi) => unknown` |

#### 菜单上下文

`DockMenuContext` 也是 `getPanelInfo(id)` 的返回类型。它提供调用时的快照，修改副本不会改变布局。

| 菜单字段    | 说明                                     | 类型                   |
| ----------- | ---------------------------------------- | ---------------------- |
| `id`        | 当前操作的目标 ID，可直接传给工作台方法  | `string`               |
| `tab`       | 目标标签，操作组合手柄时可能没有单个标签 | `DockTab \| undefined` |
| `groupId`   | 所属标签组 ID                            | `string \| undefined`  |
| `grouped`   | 是否有多个同组标签                       | `boolean`              |
| `windowId`  | 所在窗口 ID，主屏为空字符串              | `string`               |
| `frameId`   | 所在页内浮窗 ID                          | `string \| undefined`  |
| `floating`  | 是否在浮窗中                             | `boolean`              |
| `top`       | 所在浮窗是否置顶                         | `boolean`              |
| `maximized` | 当前目标是否最大化                       | `boolean`              |
| `locked`    | 工作台是否锁定                           | `boolean`              |

## 面板上下文

在工作台内的组件中调用组合式函数。如果同一业务页面还要作为普通路由打开，建议在外层面板中读取上下文，通过 props 传入业务组件。

| 组合式函数          | 调用位置                                                                    | 返回值                |
| ------------------- | --------------------------------------------------------------------------- | --------------------- |
| `useDockLayout()`   | 工作台内的子组件。调用[工作台方法](#工作台方法)，例如从设备树打开另一个面板 | `DockApi`             |
| `useDockPanel<T>()` | 已注册的面板及其子组件。读取当前实例、尺寸和联动数据                        | `DockPanelContext<T>` |

`T` 是同组发布方和接收方约定的数据类型，默认 `unknown`。类型提示在编译期生效，工作台不会校验业务数据。下面分别在两个文件中使用设备编号。

::: code-group

```vue [DeviceTree.vue]
<script setup lang="ts">
import { useDockPanel } from '@/components/DockLayout'

const { publish } = useDockPanel<string>()
</script>

<template>
  <button
    type="button"
    @click="publish('P-02')"
  >
    选择水泵 02
  </button>
</template>
```

```vue [DeviceInfo.vue]
<script setup lang="ts">
import { useDockPanel } from '@/components/DockLayout'

const { channel, selection } = useDockPanel<string>()
</script>

<template>
  <p>{{ channel }} 组 · {{ selection ?? '未选择设备' }}</p>
</template>
```

:::

[运行基础联动](../dock-layout.md#让面板联动) · [两棵设备树与跨窗口联动](./linkage.md)

在脚本中使用 `selection.value`，在模板中直接使用 `selection`。切换联动组会读取目标组最近的值，打开副屏仍属于同一个工作台。

| 上下文成员        | 说明                                             | 类型                                             |
| ----------------- | ------------------------------------------------ | ------------------------------------------------ |
| `tab`             | 当前标签的实例 ID、标题和参数                    | `ComputedRef<DockTab>`                           |
| `channel`         | 当前联动组，缺省为 `'A'`                         | `ComputedRef<string>`                            |
| `selection`       | 当前联动组最近发布的值，首次发布前为 `undefined` | `ComputedRef<T \| undefined>`                    |
| `publish(data)`   | 向当前联动组发布数据                             | `(data: T) => void`                              |
| `visible`         | 当前是否可见，可用于暂停轮询                     | `ComputedRef<boolean>`                           |
| `size`            | 面板内容区宽高，单位 px                          | `ComputedRef<{ width: number, height: number }>` |
| `setTitle(title)` | 修改本实例标题                                   | `(title: string) => void`                        |

::: details 只在可见时更新图表尺寸

```ts
import { watch } from 'vue'
import { useDockPanel } from '@/components/DockLayout'

const { visible, size } = useDockPanel()
watch(
  [visible, size],
  ([shown, { width, height }]) => {
    if (shown && width && height) {
      // 在这里调用图表的 resize 方法。
      console.log(width, height)
    }
  },
  { immediate: true },
)
```

:::

## 存储接口

仅需要[一份布局 JSON](./integration.md#获取和应用-json) 时，使用 [getLayoutJSON](#方法-getLayoutJSON) 和 [loadLayout](#方法-loadLayout)。要一起保存当前布局和所有命名方案，给 `storage` 传入 `DockStorage`。下面的示例改用会话存储，在模板中传 `:storage="storage" auto-save` 即可。

```ts
import type { DockStorage } from '@/components/DockLayout'

const storage: DockStorage = {
  load: (key) => sessionStorage.getItem(key),
  save: (key, data) => sessionStorage.setItem(key, data),
}
```

| 存储方法          | 说明                                                          | 返回值                                      |
| ----------------- | ------------------------------------------------------------- | ------------------------------------------- |
| `load(key)`       | 用字符串键读取完整存档，未找到时返回 `null`                   | `string \| null \| Promise<string \| null>` |
| `save(key, data)` | 按字符串键原样保存 `data`，它是包含当前布局和命名方案的字符串 | `void \| Promise<void>`                     |

- 存储键由 `user-id` 和 `storage-key` 生成，后者默认使用 `location.pathname`。传 `:storage="false"` 后，`auto-save` 和 `saveLayout()` 均不会写入。
- `loadLayout` 接收单份布局对象或 JSON 文本。`storage.load` 要返回上次 `storage.save` 收到的完整存档。
- `DockState` 包含 `version`、`root`、`windows`、`locked`、`fixed` 和可选的 `screens`。`screens` 记录副屏配置，`windows` 中与副屏同 ID 的分区树是该屏的停靠区，带 `host` 的浮窗属于对应副屏。
- 恢复布局保留标签、参数和窗口位置等布局数据。表单内容、联动数据、浏览器窗口句柄和撤销历史需另行管理。请勿把敏感信息放入实例参数。含副屏的快照加载后，点击「打开」恢复对应副屏。旧快照没有副屏记录时仍按页内浮窗恢复。

查看 [类型定义](../../src/components/DockLayout/types.ts) 与 [公开方法](../../src/components/DockLayout/workspace/api.ts)。
