---
title: DockLayout 组件 API
pageClass: dock-reference
description: 查询 DockLayout 属性、插槽、事件、控制方法、路由面板选项、实例配置、联动和持久化接口。
---

# DockLayout 组件 API

从 `@/components/DockLayout` 引入组件、函数和类型。第一次使用建议先运行[基础示例](../dock-layout.md#手动注册和初始布局)。

```ts
import { DockLayout, group, split, workspace } from '@/components/DockLayout'

import type { DockPanel, DockState, DockStorage, DockTab } from '@/components/DockLayout'
```

## DockLayout

### 属性

| 属性                   | 说明                                                                            | 类型                                            | 默认值              |
| ---------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------- |
| `panels`               | [手动注册](../dock-layout.md#手动注册和初始布局)的组件列表                      | `DockPanel[]`                                   | `[]`                |
| `auto-register-routes` | 读取路由自身的 [meta.dock](../dock-layout.md#在路由里注册)                      | `boolean`                                       | `false`             |
| `initial-layout`       | 首次布局和恢复默认布局的来源，已有存档优先                                      | `DockState`                                     | `workspace()`       |
| `center-id`            | 指定中心**实例** ID，提供后显示[模式切换](../dock-layout.md#自由布局和固定中心) | `string`                                        | 无                  |
| `fixed-center`         | 初始固定中心，显式传值会覆盖初始布局的 `fixed`，需要 `center-id`                | `boolean`                                       | 沿用初始布局        |
| `storage-key`          | 页面或工作台标识，同页多个工作台请分别指定                                      | `string`                                        | `location.pathname` |
| `user-id`              | 隔离不同用户的布局和方案                                                        | `string`                                        | 空字符串            |
| `storage`              | 自定义[存储接口](#存储接口)                                                     | `DockStorage`                                   | `localStorage`      |
| `auto-save`            | 操作后自动保存，关闭时仍可手动保存和读取                                        | `boolean`                                       | `false`             |
| `before-close`         | 每个待关闭实例的检查，在面板自身的检查后执行                                    | `(tab: DockTab) => boolean \| Promise<boolean>` | 无                  |

### 插槽

三个插槽都没有作用域参数。自定义按钮可通过模板引用调用[工作台方法](#打开与移动)。

| 名称     | 渲染位置         | 常见用途                                         |
| -------- | ---------------- | ------------------------------------------------ |
| `brand`  | 顶部工具栏左侧   | 页面名称、业务图标                               |
| `tools`  | 默认工具按钮之后 | [打开面板、合并标签](../dock-layout.md#业务接口) |
| `status` | 主工作台底部     | 业务状态、连接信息                               |

### 事件

| 事件     | 参数                         | 触发时机                                                                                        |
| -------- | ---------------------------- | ----------------------------------------------------------------------------------------------- |
| `change` | `(state: DockState) => void` | 布局状态改变后发送独立快照。调整大小时可能连续触发，写入后端可使用 `auto-save` 配合 `storage`。 |

## 布局与实例

### 创建布局

| 函数                        | 返回值      | 说明                                                                             |
| --------------------------- | ----------- | -------------------------------------------------------------------------------- |
| `group(...items)`           | `Group`     | 参数是一个或多个注册 ID 或 `DockTab`，首项默认激活。                             |
| `split(a, b, axis, ratio?)` | `DockNode`  | 两侧均可放组或分屏。`'x'` 左右，`'y'` 上下。`ratio` 是第一块的占比，默认 `0.5`。 |
| `workspace(root?)`          | `DockState` | 传入根节点，或省略得到空白工作区。默认无浮窗、未锁定、未固定。                   |

`DockNode` 是标签组 `Group` 或分区 `Split`。`DockState` 包含 `version`、`root`、`windows`、`locked` 和 `fixed`。建议用以上函数创建初始布局，后续用 [getLayout](#布局与方案) 获取快照。

### 面板配置

手动注册时使用 `DockPanel`。路由的 `meta.dock` 可传 `true` 或 `DockOptions`，其中标题、图标、组件分别取自 `meta.title`、`meta.icon` 和默认视图。`beforeClose` 仅用于手动注册。

| 字段                     | 说明                                                                                    | 类型                                            | 默认值                     |
| ------------------------ | --------------------------------------------------------------------------------------- | ----------------------------------------------- | -------------------------- |
| `id`                     | 注册 ID，应在工作台内唯一                                                               | `string`                                        | 手动必填，路由用名称或路径 |
| `title`                  | 抽屉和标签的默认名称                                                                    | `string`                                        | 手动必填，路由缺省用路径   |
| `component`              | Vue 组件或懒加载函数                                                                    | `Component` 或异步加载函数                      | 手动必填                   |
| `icon`                   | [离线图标名](../icons.md)                                                               | `string`                                        | `ion:cube-outline`         |
| `enabled`                | 是否加入注册表                                                                          | `boolean`                                       | `true`                     |
| `group`                  | 抽屉分组名                                                                              | `string`                                        | 组件                       |
| `order`                  | 抽屉排列顺序，较小的在前                                                                | `number`                                        | `0`                        |
| `instanceMode`           | [实例范围](#实例范围)                                                                   | `'window' \| 'global' \| 'multiple'`            | `'window'`                 |
| `multiple`               | 兼容旧配置，显式 `true` 对应 `multiple`，`false` 对应 `global`。优先使用 `instanceMode` | `boolean`                                       | 未设置                     |
| `defaultMode`            | 调用 `open()` 新建时的显示方式                                                          | `'dock' \| 'float'`                             | `'dock'`                   |
| `position`               | 程序停靠时的方向                                                                        | `Position`                                      | `'center'`                 |
| `width` / `height`       | 初始浮窗尺寸，单位 px。显式设置时也用于计算边缘停靠比例                                 | `number`                                        | 浮窗 460 × 320             |
| `minWidth` / `minHeight` | 最小宽高，单位 px，同组取最大要求                                                       | `number`                                        | 150 / 100                  |
| `closable`               | 允许关闭                                                                                | `boolean`                                       | `true`                     |
| `draggable`              | 允许拖动和改变位置                                                                      | `boolean`                                       | `true`                     |
| `floatable`              | 允许悬浮和移入独立窗口                                                                  | `boolean`                                       | `true`                     |
| `resizable`              | 允许手动调整大小                                                                        | `boolean`                                       | `true`                     |
| `maximizable`            | 允许最大化                                                                              | `boolean`                                       | `true`                     |
| `keepAlive`              | 隐藏时保留已挂载的组件，关闭后仍会卸载                                                  | `boolean`                                       | `true`                     |
| `props`                  | 静态属性，优先级低于实例 `params`，高于路由静态 props                                   | `Record<string, unknown>`                       | 无                         |
| `beforeClose`            | 返回 `false` 阻止关闭，整组关闭将逐个检查                                               | `(tab: DockTab) => boolean \| Promise<boolean>` | 无                         |

`Edge` 可取 `'left'`、`'right'`、`'top'`、`'bottom'`。`Position` 还可取 `'center'`，表示合并到标签组。关闭检查与 `closable` 的区别在于检查函数可按业务状态决定，例如有未保存内容时提示用户。

```ts
const beforeClose: DockPanel['beforeClose'] = async (tab) => {
  if (tab.type !== 'editor') return true
  return window.confirm('确认关闭编辑器？')
}
```

### 标签实例

`group('tree')` 等价于 `group({ id: 'tree', type: 'tree' })`。同一注册组件要放两份时，设置 `multiple: true`，再给每份指定不同的 `id`。

```ts
const readers = group(
  { id: 'inlet', type: 'reader', title: '入口', params: { point: 1 } },
  { id: 'outlet', type: 'reader', title: '出口', params: { point: 2 }, channel: 'B' },
)
```

| DockTab 字段 | 说明                                       | 类型                      | 默认值   |
| ------------ | ------------------------------------------ | ------------------------- | -------- |
| `id`         | 当前实例的唯一标识，供定位、关闭、合并使用 | `string`                  | 必填     |
| `type`       | 指向 `DockPanel.id`                        | `string`                  | 必填     |
| `title`      | 当前实例的标题                             | `string`                  | 注册标题 |
| `params`     | 传给组件的实例属性，需可序列化             | `Record<string, unknown>` | 无       |
| `pinned`     | 保护当前标签，禁止关闭和移动               | `boolean`                 | `false`  |
| `channel`    | 联动组，右键菜单提供 A、B、C、D            | `string`                  | `'A'`    |

### 实例范围

手动注册和路由的 `meta.dock` 都支持 `instanceMode`。选择范围时，按你希望用户再次勾选时发生什么来决定。

| 选项             | 同一窗口                       | 其他窗口已有该组件                                 |
| ---------------- | ------------------------------ | -------------------------------------------------- |
| `window`（默认） | 再次调用打开方法会定位已有面板 | 在当前窗口创建独立实例。需要保留原实例时点「移入」 |
| `global`         | 整个工作台共享一份             | 勾选框禁用，可点「移入」。调用打开方法会定位原件   |
| `multiple`       | 点加号或调用打开方法可继续添加 | 每次添加都创建新实例                               |

```ts
const panels: DockPanel[] = [
  { id: 'tree', title: '设备树', component: DeviceTree, instanceMode: 'window' },
  { id: 'settings', title: '系统设置', component: Settings, instanceMode: 'global' },
  { id: 'trend', title: '历史趋势', component: Trend, instanceMode: 'multiple' },
]
```

请保存打开方法返回的实例 ID。主副屏的同类组件有相同的 `type` 和不同的 `id`。窗口级组件移入、拖拽或整组收回时，如果目标窗口已有同类组件，操作会停止，两边的内容都保留。刷新页面不会自动打开浏览器副屏，已保存的副屏实例会作为浮窗保留在主屏。

## 工作台方法

可操作示例包括[指定停靠位置](./drag.md#停靠)、[悬浮打开](./drag.md#悬浮)、[合并标签](./drag.md#组合标签)、[拆分标签](./drag.md#拆分标签)和[跨窗口拖拽](./drag.md#独立窗口之间来回拖拽)。

在父组件中使用 `ref<InstanceType<typeof DockLayout>>()` 绑定 `<DockLayout ref="dock">`，由 `dock.value` 调用。工作台子组件可以在 `setup` 中调用 `useDockLayout()` 获取同一个 `DockController`。完整用例见[业务按钮示例](../dock-layout.md#业务接口)。

### 打开与移动

`open` 接收**注册 ID**，返回**实例 ID**。下表的 `id` 和 `target` 都使用实例 ID，作用于整组时也可用布局中的组 ID。操作会遵守锁定、固定和面板权限。

| 方法                              | 行为                                                                                               | 返回值                |
| --------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------- |
| `open(type, params?, title?)`     | 首次打开可传业务属性和标题。已有单实例时定位原件，不替换参数。未注册或不能新建时可能无返回值       | `string \| undefined` |
| `activate(id)`                    | 定位标签，恢复已最小化的组合，显示自动隐藏的面板                                                   | `void`                |
| `refresh(id)`                     | 重新挂载业务组件，本地状态重建                                                                     | `void`                |
| `close(id, others?)`              | 异步请求关闭，传 `true` 时尝试关闭同组其他可关闭标签                                               | `Promise<void>`       |
| `dock(id, side, target?)`         | 按 `Position` 直接停靠，省略目标则相对主工作区                                                     | `void`                |
| `merge(id, target)`               | 将来源并入目标标签组                                                                               | `void`                |
| `float(id)`                       | 拆出为当前窗口内的自由浮窗                                                                         | `void`                |
| `setMode(id, mode)`               | `'float'` 自由悬浮，`'dock'` 启用拖拽停靠。无停靠区时直接停靠                                      | `void`                |
| `openInWindow(type, host, mode?)` | 在指定窗口添加组件，默认 `'dock'`，也可传 `'float'`。空字符串表示主屏                              | `string \| undefined` |
| `moveToWindow(id, host, mode?)`   | 将已有实例移入指定窗口，保留原参数和组件状态。窗口 ID 可从 `popouts.targets.keys()` 获取           | `void`                |
| `popout(id)`                      | 在[独立窗口](../dock-layout.md#独立窗口与跨窗口拖动)打开。放在直接点击事件中调用，避免被浏览器拦截 | `void`                |
| `park(id, edge)`                  | 传 `Edge` 自动隐藏到四边，传 `'bottom-bar'` 最小化                                                 | `void`                |
| `restore(id)`                     | 恢复收起的面板或让浮窗重新停靠                                                                     | `void`                |
| `maximize(id)`                    | 在最大化和原尺寸间切换                                                                             | `void`                |

### 布局与方案

| 方法                | 行为                                       | 返回值                       |
| ------------------- | ------------------------------------------ | ---------------------------- |
| `setFixed(fixed)`   | 设置是否固定中心，要求已配置 `center-id`   | `void`                       |
| `toggleLock()`      | 切换工作台锁定状态                         | `void`                       |
| `equalize()`        | 均分支持调整的分区                         | `void`                       |
| `undo()` / `redo()` | 撤销或重做，无可用记录时跳过               | `Promise<void> \| undefined` |
| `getLayout()`       | 返回布局快照，可用 `JSON.stringify` 导出   | `DockState`                  |
| `loadLayout(json)`  | 读取单份布局的 JSON **字符串**并校验       | `Promise<void>`              |
| `saveLayout(name?)` | 保存当前布局，非空名称会创建或覆盖同名方案 | `Promise<void>`              |
| `removePlan(name)`  | 删除命名方案并触发保存                     | `void`                       |
| `resetLayout()`     | 恢复初始布局，保留命名方案                 | `Promise<void>`              |

## 面板上下文

在已注册的业务面板内调用 `useDockPanel()`。如果页面还要被路由直接访问，建议将该调用放在面板包装组件内，再通过 props 给业务页面传值。[基础联动示例](../dock-layout.md#让面板联动) · [双设备树与跨窗口联动](./linkage.md)

| 成员              | 类型                                             | 用法                               |
| ----------------- | ------------------------------------------------ | ---------------------------------- |
| `tab`             | `ComputedRef<DockTab>`                           | 读取当前实例的 ID、参数和联动组    |
| `visible`         | `ComputedRef<boolean>`                           | 隐藏时暂停渲染或轮询               |
| `size`            | `ComputedRef<{ width: number, height: number }>` | 获取内容区尺寸，单位 px            |
| `selection`       | `ComputedRef<unknown>`                           | 读取当前工作台、当前联动组最近的值 |
| `publish(data)`   | `(data: unknown) => void`                        | 发布数据给同组面板                 |
| `setTitle(title)` | `(title: string) => void`                        | 更新本实例标题                     |

```ts
import { watch } from 'vue'

import { useDockPanel } from '@/components/DockLayout'

const { visible, size, selection, setTitle } = useDockPanel()

watch(
  selection,
  (code) => {
    if (typeof code === 'string') setTitle('设备 ' + code)
  },
  { immediate: true },
)

watch(
  [visible, size],
  ([shown, { width, height }]) => {
    if (shown && width && height) {
      // 在这里更新业务图表的尺寸。
      console.log(width, height)
    }
  },
  { immediate: true },
)
```

## 存储接口

`storage` 接受 `DockStorage`，工作台会生成包含用户和页面的键。下例改为仅在当前浏览器会话保存，传入 `<DockLayout :storage="storage" auto-save />` 即可使用。替换为后端时，`load` 和 `save` 也可返回 Promise。

```ts
import type { DockStorage } from '@/components/DockLayout'

const storage: DockStorage = {
  load: (key) => sessionStorage.getItem(key),
  save: (key, data) => sessionStorage.setItem(key, data),
}
```

| 接口                               | 数据约定                                                                                              |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `load(key)`                        | 返回之前保存的完整字符串，没有记录时返回 `null`。                                                     |
| `save(key, data)`                  | 原样保存 `data`，其中包含当前布局和所有命名方案。                                                     |
| `getLayout()` / `loadLayout(json)` | 只处理单份布局，用于[导入与导出](../dock-layout.md#保存与恢复)。不要把存储记录直接传给 `loadLayout`。 |

布局包含分区、实例 ID、参数、活动标签、浮窗位置、隐藏和锁定状态。请勿把敏感信息放入实例参数。表单内容、联动数据、浏览器窗口句柄和撤销历史不随布局恢复。刷新主页面后，独立窗口中的分区会作为页内浮窗恢复。

类型定义见 [types.ts](../../src/components/DockLayout/types.ts)，工作台控制器入口见 [controller.ts](../../src/components/DockLayout/workspace/controller.ts)。
