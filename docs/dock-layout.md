---
title: DockLayout 拖拽布局
description: 从两个普通 Vue 组件开始，运行第一个工作台。逐步接入标签分组、路由注册、面板联动、工具栏和布局保存。
---

<script setup>
import DockExample from './.vitepress/components/DockExample.vue'
</script>

# DockLayout 拖拽布局

把 Vue 组件放在同一个工作台里，支持分屏、标签、悬浮和跨窗口拖动。[查看 API](./dock-layout/api.md)

## 基础用法

先勾选一项巡检任务，在右侧写一句交班记录。拖动分隔线，两边的内容都会保留。

<DockExample demo="quick" title="两个普通 Vue 组件组成左右分屏" :height="260" :min-width="700">

::: code-group

<<< @/.vitepress/dock-preview/quick/QuickDesk.vue [QuickDesk.vue]

<<< @/.vitepress/dock-preview/quick/TaskChecklist.vue [TaskChecklist.vue]

<<< @/.vitepress/dock-preview/quick/ShiftNotes.vue [ShiftNotes.vue]

:::

</DockExample>

点「查看代码」，把三个文件放在同一目录。工作台的配置都在 `QuickDesk.vue` 中。

1. **注册组件**　`panels` 里的每一项提供 `id`、`title`、`component`。可以直接传入已有的 Vue 组件。
2. **排列面板**　`group('tasks')` 创建标签组。用 `split` 按 `'x'` 左右分屏，`0.4` 表示左边占 40%。换成 `'y'` 就是上下分屏。
3. **挂载工作台**　将 `workspace(...)` 的结果传给 `initial-layout`，并给组件明确的高度。示例关闭了工具栏、抽屉和存储，移除这三个开关即可使用默认配置。

### 接入一个业务页

例如，把三个文件放到 `src/views/quick-desk/`，在 [src/router/index.ts](../src/router/index.ts) 的路由数组里增加一项。开发时访问 `/quick-desk`。

```ts
{
  path: '/quick-desk',
  component: () => import('@/views/quick-desk/QuickDesk.vue'),
  meta: { title: '巡检工作台' },
},
```

嵌入现有页面时，可把 `260px` 改成 `100%`，并保证父容器有高度。独立页面可用 `100vh`。

[练习拖拽](./dock-layout/drag.md) · [面板联动](#让面板联动) · [配置菜单和副屏](./dock-layout/integration.md) · [用 JSON 启动](./dock-layout/integration.md#替换默认文件)

## 多标签与组件抽屉 {#手动注册和初始布局}

在设备树选择「水泵 02」，查看右侧标题。点击「历史趋势」，同一组标签就会切换内容。

<DockExample demo="basic" title="设备树、曲线与标签切换" :height="490">

::: code-group

<<< @/.vitepress/dock-preview/EquipmentDesk.vue [EquipmentDesk.vue]

<<< @/../src/views/dock-lab/panels/DeviceTree.vue [DeviceTree.vue]

<<< @/../src/views/dock-lab/panels/LiveTrend.vue [LiveTrend.vue]

<<< @/../src/views/dock-lab/panels/HistoryTrend.vue [HistoryTrend.vue]

<<< @/../src/views/dock-lab/panels/DeviceInfo.vue [DeviceInfo.vue]

<<< @/../src/views/dock-lab/devices.ts [devices.ts]

<<< @/../src/views/dock-lab/shared/FlowChart.vue [FlowChart.vue]

<<< @/../src/views/dock-lab/shared/curve.ts [curve.ts]

:::

</DockExample>

示例在 `EquipmentDesk.vue` 中分别注册设备树、实时曲线、历史趋势和设备属性。它们的文件放在 `src/views/dock-lab/panels/`，图表和曲线算法放在同级的 `shared/`，设备数据由 `devices.ts` 提供。

示例开启了 `context-menu`。工作台默认保留浏览器右键行为。可按需[配置菜单](./dock-layout/integration.md#配置标题菜单)，也能从[菜单命令对照表](./dock-layout/api.md#菜单命令对照表)找到对应方法。

### 读懂这一行布局

```ts
const initial = workspace(split(group('tree'), group('trend', 'history'), 'x', 0.3))
```

| 想改变什么     | 改哪里的代码                                                                               |
| -------------- | ------------------------------------------------------------------------------------------ |
| 允许添加的组件 | `panels` 注册了四种。这里只排入三种，「设备属性」待用户添加。                              |
| 初始显示的标签 | `group('trend', 'history')` 把两项放在一起，排第一的默认显示。只放一项也用 `group`。       |
| 分屏方向和占比 | `'x', 0.3` 表示左右分屏，左侧占可用宽度的 30%，受最小宽度约束。改成 `'y'` 就是上方占 30%。 |
| 从空白开始     | 用 `workspace()` 或省略 `initial-layout`。组件仍在左侧抽屉里。                             |

### 从左侧添加组件

想直接练习拖动，可以打开[停靠示例](./dock-layout/drag.md#停靠)或[悬浮示例](./dock-layout/drag.md#悬浮)。

点击示例左侧中间的网格图标，搜索「设备属性」。**先选停靠或悬浮，再勾选组件**。有停靠面板时两种方式都会先在中间显示，区别在于接下来怎么拖。

| 显示方式     | 已有停靠分区时                                                                 | 没有停靠分区时             |
| ------------ | ------------------------------------------------------------------------------ | -------------------------- |
| 停靠（默认） | 拖动标题时面板变为半透明。拖到曲线中央合并为标签，拖到右边缘并松手则左右分屏。 | 直接铺满当前窗口。         |
| 悬浮         | 拖动时保持不透明，贴边仍悬浮。点图钉启用拖拽停靠，再拖到目标处。               | 居中悬浮。点图钉直接铺满。 |

点击标题栏「切换为悬浮」可以反向切换。也可以在抽屉里直接切换同一行的显示方式。

::: details 勾选、移入和加号有什么区别？

- **勾选框**表示当前窗口正在使用该实例，包括后台标签、最小化和自动隐藏的面板。点已勾选的名称可定位，取消勾选会尝试关闭。
- **勾选添加**默认在当前窗口新开一份。副屏已经有设备树时，在主屏勾选设备树，两边可以分别搜索不同设备。
- **从主屏移入 / 从副屏移入**会把原组件连同当前状态一起搬过来。源窗口即使变空也会保持打开。可在[跨窗口示例](./dock-layout/drag.md#独立窗口之间来回拖拽)中对比这两种操作。
- **加号**只在当前窗口已有允许多开的组件时出现。[多实例示例](#让面板联动)可以试用。

抽屉可以按组件名、注册 ID 或分组名搜索。点外部或按 <kbd>Esc</kbd> 收起。左侧按钮闲置 5 秒后淡化，指针移入或键盘聚焦即可恢复，不占用工作区宽度。

:::

### 自由布局和固定中心

在上方的设备树示例里，点击工具栏的「自由布局」。按钮显示**当前模式**。切换后，「实时曲线」带图钉，关闭按钮不可用，但仍能拖分隔线、切换到历史趋势。再点「固定中心」即可解除保护。

| 需求                     | 怎么设置                                               | 影响范围                                                               |
| ------------------------ | ------------------------------------------------------ | ---------------------------------------------------------------------- |
| 可以清空工作区           | 默认自由布局                                           | 所有面板遵循自身的操作权限。                                           |
| 地图、曲线等必须留在主屏 | `center-id="trend"`，需要默认固定时再加 `fixed-center` | 保护指定实例，禁止关闭、移走、悬浮和随组弹出。尺寸与位置仍由分区决定。 |
| 临时防止误关某个标签     | 右键标签 → 固定组件                                    | 只保护这一个实例。再右键选择「解除固定」。                             |
| 临时停止编辑布局         | 点工具栏的锁形按钮                                     | 整个工作台停止增删、移动和缩放，仍可切换标签、最大化和操作业务内容。   |

省略 `center-id` 时隐藏模式切换按钮。用 [setFixed](./dock-layout/api.md#布局与方案) 也可以切换。切换到固定中心时，已移出的中心会回到主屏，已关闭的中心按初始配置或注册 ID 重新创建。如果中心在副屏且主屏已有同类的窗口级实例，工作台会保留两边的内容。先关闭主屏的副本，再固定中心。

## 在路由里注册

这个示例从空工作区开始。点左侧网格图标，在「设备管理」下勾选「车间设备」，表格直接铺满。搜索「检修记录」找不到结果，因为这条路由设置了 `dock: false`。

<DockExample demo="routes" title="从路由添加车间设备" :height="390">

::: code-group

<<< @/.vitepress/dock-preview/RouteDesk.vue [RouteDesk.vue]

<<< @/.vitepress/dock-preview/routes.ts [routes.ts]

:::

</DockExample>

将 `routes.ts` 中的记录并入应用的路由数组，在工作台上开启 `auto-register-routes`。示例只加载这两条业务路由，接入项目后会扫描应用里符合条件的所有路由。

- `meta.dock: true` 使用默认配置。传对象可以指定 `id`、`group`、`order` 和[面板选项](./dock-layout/api.md#面板配置)。省略、设为 `false` 或 `{ enabled: false }` 都不会注册。
- 每条记录单独决定，子路由不继承。跳过重定向、别名和无默认视图的记录。菜单是否隐藏可单独配置。
- 默认注册 ID 优先取路由名，其次取路径。手动 `panels` 中的同 ID 配置优先，手动设置 `enabled: false` 可以移除同名路由面板。
- 面板复用默认视图、标题、图标和静态路由 props。打开时地址保持不变，`useRoute()` 仍指向工作台页面。动态参数请作为组件 props 传入。只注册当前用户有权使用的业务组件。

## 让面板联动

同组面板通过 `publish` 发送数据，通过 `selection` 读取本组最近一次收到的值。没有指定 `channel` 的实例属于 A 组。

1. 在左侧点「水泵 02」。上方的 A 组读数变为 **138.6 m³/h**，下方的 B 组仍显示「等待同组设备」。
2. 右键「下方读数」，选择「联动组 → A」。两个面板现在显示同一条读数。再点「水泵 01」，观察两处一起更新。

<DockExample demo="channels" title="一个设备选择器和两个读数面板" :height="424">

::: code-group

<<< @/.vitepress/dock-preview/signal/ChannelDesk.vue [ChannelDesk.vue]

<<< @/.vitepress/dock-preview/signal/PumpPicker.vue [PumpPicker.vue]

<<< @/.vitepress/dock-preview/signal/FlowReading.vue [FlowReading.vue]

<<< @/.vitepress/dock-preview/signal/reading.ts [reading.ts]

:::

</DockExample>

展开「查看代码」，将四个文件放进同一目录。按数据流阅读即可。

| 文件              | 看哪一行                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| `ChannelDesk.vue` | `component: PumpPicker` 注册发送组件。`FlowReading` 注册一次，使用两个实例 ID 分别放进 A、B 组。 |
| `PumpPicker.vue`  | `@click="publish(pump)"` 将选中的设备和流量发给本组，发送方无需知道有哪些接收方。                |
| `FlowReading.vue` | 模板读取 `selection.flow`。还没有收到数据时，`selection` 为 `undefined`。                        |
| `reading.ts`      | 共享 `Reading` 类型，约定 `device` 是设备名、`flow` 是流量。                                     |

`useDockPanel<Reading>()` 让发送和接收都获得字段提示。脚本中用 `selection.value` 和 `channel.value`，模板中直接用 `selection` 和 `channel`。联动数据由当前工作台维护，晚打开的面板也能读到最近一次选择。

在抽屉点「读数」旁的加号试试多开。面板注册时设置 `instanceMode: 'multiple'`，每次调用 `open('reader')` 都会得到新的实例 ID。可用 `setChannel(id, 'B')` 单独切换其中一个实例。

[双设备树与跨窗口联动](./dock-layout/linkage.md) · [面板上下文 API](./dock-layout/api.md#面板上下文)

## 自定义工具栏与分屏 {#业务接口}

在这个四分区示例里，先拖动**中央交点**，同时调整四块区域。再点「打开历史」弹出历史曲线，点「合并到曲线」把它放进左上角的标签组。点「撤销」可以退回合并前的状态。

<DockExample demo="controls" title="分隔线交点、业务按钮与布局保存" :height="640">

::: code-group

<<< @/.vitepress/dock-preview/ControlDesk.vue [ControlDesk.vue]

<<< @/../src/views/dock-lab/panels/AlarmList.vue [AlarmList.vue]

<<< @/../src/views/dock-lab/panels/LiveData.vue [LiveData.vue]

<<< @/../src/views/dock-lab/shared/EventTable.vue [EventTable.vue]

:::

</DockExample>

| 页面操作         | 对应代码或配置                                                                                     |
| ---------------- | -------------------------------------------------------------------------------------------------- |
| 上下两行各分两列 | 两个 `split(…, 'x', 0.56)` 用 `split(…, 'y')` 组合。对齐后交点可一起拖动。                         |
| 在右侧加业务按钮 | `#tools` 插槽内的按钮通过模板引用调用 [工作台方法](./dock-layout/api.md#打开与移动)。              |
| 打开历史         | `open('history')` 使用 `defaultMode: 'float'`。已存在的单实例会被定位，不会重复创建。              |
| 合并到曲线       | `merge(history, target)` 的两个参数都是 `open()` 返回的实例 ID。先打开目标，避免用户已将曲线关闭。 |
| 刷新后恢复布局   | `storage-key="monitor-desk"` 区分页面，`auto-save` 在操作后自动保存。                              |

**抽屉和代码打开的区别**　抽屉把位置交给用户选择。业务代码调用 `open()` 时，组件按 `defaultMode` 和 `position` 直接放置。需要指定另一个面板作为参照时，调用 `dock(id, 'right', target)`。

### 拖动、组合和拆分

[组合标签](./dock-layout/drag.md#组合标签) · [拆分标签](./dock-layout/drag.md#拆分标签) · [组合和拆分浮窗](./dock-layout/drag.md#组合和拆分浮窗) · [交叉点调整大小](./dock-layout/drag.md#交叉点调整大小)

::: details 键盘和鼠标操作速查

| 目标               | 操作                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| 调整相邻区域       | 拖动分隔线改变宽或高，拖十字或 T 字交点同时调整两个方向。双击线或交点均分。                                |
| 移动单个标签或整组 | 拖标签名移动一个，拖标签栏空白处移动整组。停靠时鼠标旁显示被拖动的名称。按 <kbd>Esc</kbd> 取消。           |
| 合并或拆出分区     | 拖到中心合并，到四边分屏，到最外侧拆分整个工作区。也可以右键使用「拆分标签」或「整体停靠」选择方向。       |
| 拆出浮窗           | 用「切换为悬浮」或按住 <kbd>Alt</kbd> 拖出。拖浮窗的四边或四角调大小。                                     |
| 组合两个浮窗       | 按住 <kbd>Shift</kbd> 拖到另一个浮窗的中心或方向指示器。拖左上角移动手柄搬动整个组合，拖单个标签拆出。     |
| 暂时收起           | 右键标签可最小化、自动隐藏到四边，也可刷新组件。点底部条目恢复，或从抽屉点名称定位。双击标题栏切换最大化。 |
| 关闭标签或整组     | 名称旁的 × 关闭一个，最右侧 × 关闭该标签组。含固定或禁止关闭的标签时，整组关闭按钮不可用。                 |

**试试找回后台标签**　在[多标签示例](#手动注册和初始布局)的自由布局下，右键「实时曲线」选择「整组悬浮」，再点浮窗上的减号最小化组合。打开左侧抽屉，点已勾选的「历史趋势」名称。工作台会恢复整组并选中「历史趋势」。这个过程对应 `activate('history')`。

:::

### 独立窗口与跨窗口拖动

默认只允许同时打开 1 个副屏。两个窗口的示例显式设置了 `:max-windows="2"`。可以用 `openWindow()` 新建空白副屏，也可以先用 `workspace(main, screens)` [配置每一屏的内容](./dock-layout/integration.md#配置主屏和副屏)。

[打开跨窗口拖拽示例](./dock-layout/drag.md#独立窗口之间来回拖拽)，可以直接弹出两个副屏，练习在它们之间往返拖动。

关闭副屏中的组件会删除它，删空后窗口仍保留。想把内容带回主屏时，选择「收回到工作台」。

::: details 在上面的四分区示例中练习跨窗口拖动

1. 点击示例下方的「单独运行」，在新标签页中试用。右键「设备属性」→「在独立窗口打开」，允许本站弹窗。要带走一组标签，选「整组在独立窗口打开」。悬浮组合可以点左上角手柄，选「组合在独立窗口打开」。
2. 将两个窗口并排，把「实时数据」拖到副屏「设备属性」下方分屏，再拖回主屏。副屏同样支持添加、分组、交点缩放和悬浮。拖动副屏顶栏「独立工作区」可以移动全部停靠分区。
3. 拖动自由浮窗跨窗时保持不透明，松手才转移。相邻工作区会各自显示一部分，浏览器边框和桌面空隙无法显示网页内容。窗口重叠时只在鼠标所在的工作区显示。空间不足时会适配可见范围。
4. 直接关闭浏览器副屏会尝试关闭其中的组件，可以从主屏撤销。锁定、受保护或关闭检查未通过时，可通过「副屏」重新打开保留的内容。

:::

### 保存与恢复

**项目默认布局放在哪里？** 实验室从 [default-layout.json](../src/views/dock-lab/default-layout.json) 加载默认布局。选择「布局方案 → 导出 JSON」，用下载的文件替换它，再点「恢复默认布局」。[查看入口和可操作示例](./dock-layout/integration.md#替换默认文件)。

**业务自己保存时**，传 `:storage="false"`，用 `desk.value?.getLayoutJSON()` 获取当前布局，直接交给自己的保存函数。加载时用 `loadLayout(json)`。

拖一下分隔线，再点示例下方的「重新加载」，观察上次布局是否保留。要重新练习，先解锁，再选择「布局方案 → 恢复默认布局」。未开启自动保存且启用了内置存储的页面，需要手动点「保存」才会在重新加载后保留更改。

- **另存为**　从「布局方案」输入名称再另存。恢复默认布局会保留命名方案。一次拖动占一次撤销记录，最多保留 40 步。
- **导入与导出**　通过布局方案菜单传递 JSON。目标工作台需要注册所用组件。导入会校验布局，恢复时也会检查即将关闭的组件。
- **按用户保存**　登录后传入稳定的 `user-id`。需要后端保存时实现 [DockStorage](./dock-layout/api.md#存储接口)。

## 常见问题

| 现象                 | 检查方法                                                                                                          |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 页面空白或工作区过矮 | 先设 `height: 80vh` 验证。百分比高度依赖父容器。                                                                  |
| 只显示一个分区       | 主工作台宽度小于 680px 时使用选择器切换。点击「单独运行」或加宽容器恢复分屏。独立副屏保留分区，空间不足时可滚动。 |
| 修改初始布局后无变化 | 读取已保存布局优先。先另存方案，再恢复默认布局。                                                                  |
| 不能移动或关闭某个组 | 依次检查布局锁、固定中心、右键固定、面板权限和关闭检查。                                                          |
| 需要体验完整业务联动 | 运行 `npm run dev`，打开 `/dock`。[拖拽布局实验室](../src/views/dock-lab/index.vue) 仅在开发环境注册。            |
