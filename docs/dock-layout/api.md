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

| 属性                   | 说明                                                                                            | 类型                                            | 默认值              |
| ---------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------- |
| `panels`               | [手动注册](../dock-layout.md#手动注册和初始布局)的组件列表                                      | `DockPanel[]`                                   | `[]`                |
| `auto-register-routes` | 读取路由自身的 [meta.dock](../dock-layout.md#在路由里注册)                                      | `boolean`                                       | `false`             |
| `initial-layout`       | [默认文件或布局对象](./integration.md#替换默认文件)，用于首次加载和恢复默认，有存档时优先读存档 | `DockState \| string`                           | `workspace()`       |
| `context-menu`         | [启用并编排标题菜单](#自定义菜单)，`true` 打开全部内置命令                                      | `DockMenuConfig`                                | `false`             |
| `link-channels`        | 联动组菜单的选项，按顺序显示                                                                    | `readonly string[]`                             | `['A','B','C','D']` |
| `toolbar`              | 显示主屏内置工具栏及其插槽                                                                      | `boolean`                                       | `true`              |
| `library`              | 显示各屏左侧的添加组件抽屉                                                                      | `boolean`                                       | `true`              |
| `max-windows`          | [同时打开的独立窗口数量](#独立窗口)，主屏和页内浮窗不计入，0 禁止新开                           | `number`                                        | `1`                 |
| `center-id`            | 指定中心**实例** ID，提供后显示[模式切换](../dock-layout.md#自由布局和固定中心)                 | `string`                                        | 无                  |
| `fixed-center`         | 初始固定中心，显式传值会覆盖初始布局的 `fixed`，需要 `center-id`                                | `boolean`                                       | 沿用初始布局        |
| `storage-key`          | 页面或工作台标识，同页多个工作台请分别指定                                                      | `string`                                        | `location.pathname` |
| `user-id`              | 隔离不同用户的布局和方案                                                                        | `string`                                        | 空字符串            |
| `storage`              | 自定义[存储接口](#存储接口)，传 `false` 关闭内置读写、保存按钮和命名方案                        | `DockStorage \| false`                          | `localStorage`      |
| `auto-save`            | 操作后自动保存，关闭时仍可手动保存和读取                                                        | `boolean`                                       | `false`             |
| `before-close`         | 每个待关闭实例的检查，在面板自身的检查后执行                                                    | `(tab: DockTab) => boolean \| Promise<boolean>` | 无                  |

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
| `ready`  | `(state: DockState) => void` | 默认布局或存档加载完成后触发，切换用户或存储键重新加载时也触发。                                |
| `change` | `(state: DockState) => void` | 布局状态改变后发送独立快照。调整大小时可能连续触发，写入后端可使用 `auto-save` 配合 `storage`。 |

## 布局与实例

### 创建布局

| 函数                         | 返回值      | 说明                                                                             |
| ---------------------------- | ----------- | -------------------------------------------------------------------------------- |
| `group(...items)`            | `Group`     | 参数是一个或多个注册 ID 或 `DockTab`，首项默认激活。                             |
| `split(a, b, axis, ratio?)`  | `DockNode`  | 两侧均可放组或分屏。`'x'` 左右，`'y'` 上下。`ratio` 是第一块的占比，默认 `0.5`。 |
| `workspace(root?, screens?)` | `DockState` | 主屏分区和[副屏配置](#独立窗口)数组。可省略参数得到空白工作区。                  |

`DockNode` 是标签组 `Group` 或分区 `Split`。`DockState` 包含 `version`、`root`、`windows`、`locked`、`fixed` 和可选的 `screens`。`screens` 记录副屏 ID 与窗口选项，`windows` 中同 ID 的分区树是该屏的停靠区，带 `host` 的浮窗属于对应的副屏。建议用以上函数创建初始布局，后续用 [getLayout](#布局与方案) 获取快照。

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
| `contextMenu`            | 单独覆盖此组件的右键和「…」菜单，传 `false` 关闭                                        | `DockMenuConfig`                                | 继承工作台                 |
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

请保存打开方法返回的实例 ID。主副屏的同类组件有相同的 `type` 和不同的 `id`。窗口级组件移入、拖拽或整组收回时，如果目标窗口已有同类组件，操作会停止，两边的内容都保留。刷新后已保存的副屏仍保留自己的布局。在「副屏」中重新打开即可。

## 工作台方法

父页面用 `ref<DockApi>()`，在模板上绑定 `<DockLayout ref="desk" />`。工作台子组件可以在 `setup` 中调用 `useDockLayout()`。两种入口和自定义菜单的第二个参数提供相同的方法。

从旧版升级时，原来用 `popouts.targets.keys()` 获取窗口 ID 的代码可改为 `desk.value?.getWindows().filter(w => w.open).map(w => w.id)`。布局数据通过 `getLayout()` 读取。公开方法不再暴露内部可写状态和 DOM 节点。

```ts
import { ref } from 'vue'
import type { DockApi } from '@/components/DockLayout'

const desk = ref<DockApi>()

function showTrend() {
  const id = desk.value?.open('trend')
  if (id) desk.value?.setChannel(id, 'B')
}
```

### 打开与移动

`open` 使用注册 ID，返回值是实例 ID。下面的 `id` 和 `target` 使用实例 ID，作用于整组时也可用布局中的组 ID。位置参数 `side` 见 [面板配置](#面板配置)。

| 方法                          | 行为                                                                                      | 返回值                         |
| ----------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------ |
| `open(type, params?, title?)` | 按注册配置和实例范围打开，已存在时定位且保留原参数                                        | `string \| undefined`          |
| `activate(id)`                | 定位标签，恢复已最小化的组合或显示自动隐藏的面板                                          | `void`                         |
| `getPanelInfo(id)`            | 读取实例和所属组、窗口、悬浮、置顶、最大化及锁定状态                                      | `DockMenuContext \| undefined` |
| `setTitle(id, title)`         | 更新实例标题，面板内部也可用 `useDockPanel().setTitle()`                                  | `void`                         |
| `allowed(id, action)`         | 按锁定、固定和面板权限判断是否可操作。可查 `move`、`float`、`close`、`resize`、`maximize` | `boolean`                      |
| `dock(id, side, target?)`     | 相对目标或主屏直接停靠，`center` 表示合并                                                 | `void`                         |
| `merge(id, target)`           | 将来源并入目标标签组                                                                      | `void`                         |
| `setMode(id, mode)`           | `float` 自由悬浮，`dock` 启用拖拽停靠。无停靠区时直接停靠                                 | `void`                         |
| `park(id, edge)`              | 传 `Edge` 自动隐藏到四边，传 `bottom-bar` 最小化                                          | `void`                         |

### 菜单命令对照表

`context-menu` 接受布尔值或有序数组。数组中的字符串使用下列命令名。多个标签才会出现拆分操作，浮窗才会出现置顶等操作。当前没有可见命令时，标题栏隐藏「…」，右键保留浏览器默认行为。隐藏菜单不限制直接调用。打开窗口和关闭组件还会检查窗口上限、浏览器弹窗权限和关闭钩子。

| 菜单键        | 菜单项                             | 直接调用                                                 |
| ------------- | ---------------------------------- | -------------------------------------------------------- |
| `refresh`     | 刷新组件                           | `refresh(id)`，重新挂载实例                              |
| `moveToMain`  | 移回主工作台                       | `moveToMain(id, edge?)`，默认右侧                        |
| `popoutGroup` | 整组在独立窗口打开                 | `popoutGroup(id)`，传组内任一标签 ID                     |
| `popout`      | 在独立窗口打开、组合在独立窗口打开 | `popout(id)`，组合手柄传浮窗 ID                          |
| `pin`         | 固定组件、解除固定                 | `setPinned(id, true)` 或 `setPinned(id, false)`          |
| `channel`     | 联动组                             | `setChannel(id, 'B')`，也可用自定义非空组名              |
| `alwaysOnTop` | 窗口置顶、取消置顶                 | `setAlwaysOnTop(id, true)` 或 `false`，只影响页内浮窗    |
| `restore`     | 重新停靠                           | `restore(id)`，也能恢复已收起的面板                      |
| `float`       | 独立悬浮、窗口内悬浮               | `float(id)`，在所在屏内自由悬浮                          |
| `floatGroup`  | 整组悬浮                           | `floatGroup(id)`                                         |
| `maximize`    | 最大化、还原                       | `maximize(id)` 在两种状态间切换，`unmaximize()` 直接还原 |
| `minimize`    | 最小化                             | `minimize(id)`                                           |
| `dock`        | 整体停靠、窗口内停靠               | `dockToEdge(id, 'right')`，相对当前屏幕                  |
| `split`       | 拆分标签                           | `splitTab(id, 'bottom')`，相对所属标签组                 |
| `autoHide`    | 自动隐藏                           | `autoHide(id, 'left')`                                   |
| `closeOthers` | 关闭组内其他标签                   | `closeOthers(id)`，跳过受保护的同组标签                  |
| `closeGroup`  | 关闭整组                           | `closeGroup(id)`，有任一项受保护时保留整组               |
| `close`       | 关闭                               | `close(id)`，传 `close(id, true)` 等同于关闭其他标签     |

`close`、`closeGroup`、`closeOthers` 返回 `Promise<boolean>`，只有实际关闭成功才为 `true`。`popout` 和 `popoutGroup` 返回窗口 ID 或 `undefined`。其余菜单方法直接执行，无返回值。

### 自定义菜单

`DockMenuConfig` 可以混排内置命令和自定义项。[试用菜单示例](./integration.md#配置标题菜单)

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

| 自定义项    | 类型                                              | 用途                         |
| ----------- | ------------------------------------------------- | ---------------------------- |
| `label`     | `string`                                          | 显示文字                     |
| `visible?`  | `(ctx: DockMenuContext) => boolean`               | 返回 `false` 时隐藏          |
| `disabled?` | `boolean \| ((ctx: DockMenuContext) => boolean)`  | 禁用但仍显示                 |
| `onSelect`  | `(ctx: DockMenuContext, api: DockApi) => unknown` | 执行业务操作，可返回 Promise |

`DockMenuContext` 提供 `id`、`tab?`、`groupId?`、`grouped`、`windowId`、`frameId?`、`floating`、`top`、`maximized`、`locked`。主屏的 `windowId` 是空字符串。组合手柄可能没有单个 `tab`。修改上下文中的副本不会改变布局。

### 独立窗口

[配置主副屏并打开示例](./integration.md#配置主屏和副屏) · [练习跨窗拖拽](./drag.md#独立窗口之间来回拖拽)

| 方法                              | 行为                                                                             | 返回值                |
| --------------------------------- | -------------------------------------------------------------------------------- | --------------------- |
| `openWindow()`                    | 创建空白副屏                                                                     | `string \| undefined` |
| `openWindow(id)`                  | 打开已配置的副屏，已打开时定位。未知 ID 返回 `undefined`                         | `string \| undefined` |
| `openWindow(options)`             | 按 `DockWindowOptions` 新建窗口，已有同 ID 时复用，不覆盖现有内容                | `string \| undefined` |
| `canOpenWindow(id?)`              | 不传 ID 检查能否新建，传 ID 检查已配置的副屏能否打开或定位。未知 ID 返回 `false` | `boolean`             |
| `getWindows()`                    | 列出副屏配置、是否打开 `open` 及当前实例 ID 数组 `panelIds`，不含主屏            | `DockWindowInfo[]`    |
| `openInWindow(type, host, mode?)` | 在已打开的屏幕添加组件，`host` 为空字符串表示主屏。默认 `dock`，也可传 `float`   | `string \| undefined` |
| `moveToWindow(id, host, mode?)`   | 移入一个已有实例，保留组件状态。目标为空且使用 `dock` 时直接铺满                 | `void`                |
| `recallWindow(id)`                | 将副屏内容收回主屏。发生冲突时两边都不改                                         | `boolean`             |
| `closeWindow(id)`                 | 经过权限和关闭检查后删除该副屏与其中内容。只关闭组件请用 `close`                 | `Promise<boolean>`    |

`DockWindowOptions` 适用于 `workspace(root, screens)` 和 `openWindow(options)`。各字段均可省略。

| 字段              | 说明                                                          |
| ----------------- | ------------------------------------------------------------- |
| `id`              | 稳定的窗口 ID。省略时自动生成，可通过 `getWindows()` 查询     |
| `title`           | 副屏标题。省略时浏览器标题随组件变化                          |
| `width`、`height` | 请求的初始窗口尺寸，默认 900 × 600 px，实际以浏览器为准       |
| `root`            | 副屏停靠树，传 `group`、`split` 或省略留空                    |
| `windows`         | 副屏中的页内浮窗列表，类型为 `Frame[]`，工作台自动填写 `host` |

### 布局与方案

| 方法                               | 行为                                                           | 返回值                                    |
| ---------------------------------- | -------------------------------------------------------------- | ----------------------------------------- |
| `getLayout()`                      | 独立快照，修改返回值不影响页面                                 | `DockState`                               |
| `getLayoutJSON(pretty?)`           | 获取单份布局的 JSON 字符串，传 `true` 使用与文件导出相同的缩进 | `string`                                  |
| `loadLayout(layout)`               | 应用布局对象或 JSON 文本，校验或关闭检查未通过时保留原状态     | `Promise<boolean>`                        |
| `resetLayout()`                    | 恢复 `initial-layout`，保留命名方案                            | `Promise<boolean>`                        |
| `isReady()`、`isLocked()`          | 查询存档读取和锁定状态。未就绪期间处于锁定状态                 | `boolean`                                 |
| `setLocked(value)`、`toggleLock()` | 设定或切换工作台锁定状态                                       | `void`                                    |
| `setFixed(fixed)`                  | 设置是否固定中心，要求已配置 `center-id`。实例冲突时保持原布局 | `void`                                    |
| `equalize(id?)`                    | 均分可调整分区，可只指定一个分区 ID                            | `void`                                    |
| `canUndo()`、`canRedo()`           | 查询是否允许撤销或重做                                         | `boolean`                                 |
| `undo()`、`redo()`                 | 撤销或重做，无可用记录时跳过                                   | `Promise<boolean> \| undefined`           |
| `getPlans()`                       | 获取内置命名方案的副本                                         | `Array<{ name: string, layout: string }>` |
| `saveLayout(name?)`                | 使用内置存储保存当前布局，非空名称会创建或覆盖同名方案         | `Promise<void>`                           |
| `removePlan(name)`                 | 删除命名方案并触发保存                                         | `void`                                    |

只保存业务布局时使用 `getLayoutJSON()` 即可。[替换项目默认文件](./integration.md#替换默认文件) · [单份 JSON 往返示例](./integration.md#获取和应用-json)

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

`storage` 省略时默认使用本地存储。传 `false` 后不读写内置存档，`auto-save` 和 `saveLayout()` 不会写入。传 `DockStorage` 可自定义存储位置，工作台会生成包含用户和页面的键。下例改为仅在当前浏览器会话保存，传入 `<DockLayout :storage="storage" auto-save />` 即可使用。替换为后端时，`load` 和 `save` 也可返回 Promise。

```ts
import type { DockStorage } from '@/components/DockLayout'

const storage: DockStorage = {
  load: (key) => sessionStorage.getItem(key),
  save: (key, data) => sessionStorage.setItem(key, data),
}
```

| 接口                                   | 数据约定                                                                                              |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `load(key)`                            | 返回之前保存的完整字符串，没有记录时返回 `null`。                                                     |
| `save(key, data)`                      | 原样保存 `data`，其中包含当前布局和所有命名方案。                                                     |
| `getLayoutJSON()` / `loadLayout(json)` | 只处理单份布局，用于[导入与导出](../dock-layout.md#保存与恢复)。不要把存储记录直接传给 `loadLayout`。 |

布局包含分区、实例 ID、参数、活动标签、浮窗位置、隐藏和锁定状态。请勿把敏感信息放入实例参数。表单内容、联动数据、浏览器窗口句柄和撤销历史不随布局恢复。重新载入含 `screens` 的快照时，副屏等待点击「打开」后显示。没有副屏记录的旧版快照仍按页内浮窗恢复。

类型定义见 [types.ts](../../src/components/DockLayout/types.ts)，工作台控制器入口见 [controller.ts](../../src/components/DockLayout/workspace/controller.ts)。
