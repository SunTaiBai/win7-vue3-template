---
title: DockLayout 面板联动与跨窗口同步
description: 用两棵设备树分别驱动实时曲线、设备属性和历史趋势。按文件阅读发布、接收、切组与副屏代码。
---

<script setup>
import DockExample from '../.vitepress/components/DockExample.vue'
</script>

# 面板联动与跨窗口同步

联动组决定哪些面板共享选择。设备树只发布设备编号，曲线和属性面板各自读取编号、展示数据。第一次接入可以先看[一个发送组件和一个接收组件](../dock-layout.md#让面板联动)。

## 两棵设备树分别控制面板

- 上排是 **A 组**。点设备树 1 的「水泵 03」，实时曲线和设备属性一起更新，设备编号变成 `P-03`。
- 下排是 **B 组**。点设备树 2 的「风机 01」，只有历史趋势切换。上排仍然显示「水泵 03」。

<DockExample demo="linkage" title="双设备树分组联动与跨窗口同步" :height="740">

::: code-group

<<< @/.vitepress/dock-preview/linkage/LinkedDesk.vue [LinkedDesk.vue]

<<< @/.vitepress/dock-preview/linkage/DeviceTree.vue [DeviceTree.vue]

<<< @/.vitepress/dock-preview/linkage/LiveTrend.vue [LiveTrend.vue]

<<< @/.vitepress/dock-preview/linkage/DeviceInfo.vue [DeviceInfo.vue]

<<< @/.vitepress/dock-preview/linkage/HistoryTrend.vue [HistoryTrend.vue]

<<< @/.vitepress/dock-preview/linkage/PowerChart.vue [PowerChart.vue]

<<< @/.vitepress/dock-preview/linkage/devices.ts [devices.ts]

:::

</DockExample>

展开代码，先看 `LinkedDesk.vue` 的注册表，再对照 `DeviceTree.vue` 的点击事件和 `DeviceInfo.vue` 的 `selection`。曲线使用模拟功率数据，是否联动可直接看面板里的组名和设备名。

## 在两个独立窗口之间联动

建议点「单独运行」打开完整示例。需要允许本站弹出窗口。

1. 点「弹出设备树 1」，回到主屏再点「弹出实时曲线」。两个窗口都由同一个工作台打开。
2. 在设备树窗口点「水泵 02」。另一个窗口的实时曲线切换到「水泵 02」，主屏的属性跟着显示 `P-02`。
3. 在主屏的设备树 2 点「风机 02」。历史趋势跟随切换，独立窗口中的实时曲线仍显示「水泵 02」。
4. 在两个副屏分别点「收回到工作台」，已选设备会保留。也可以[拖回单个标签](./drag.md#独立窗口之间来回拖拽)。

副屏沿用所属工作台的联动数据，无需转发消息。分别点两次「单独运行」会创建两个工作台，它们的 A 组彼此独立。

### 运行时换组

右键「实时曲线」，选择「联动组 → B」。曲线立即读取设备树 2 最近选择的设备，设备属性仍然跟随设备树 1。切到没有数据的 C 组时，曲线显示「等待同组选择设备」。

菜单和业务按钮可以使用同一个方法。以下写法假设父页面已通过 `ref="desk"` 取得工作台。

```ts
desk.value?.setChannel('trend', 'B')
```

## 接入自己的业务页面

将示例的七个文件放在同一目录，用 `LinkedDesk.vue` 作为入口。只需要设备树和属性的页面，可以只保留这两个面板的注册项、布局和数据文件。

| 文件               | 职责                                           |
| ------------------ | ---------------------------------------------- |
| `LinkedDesk.vue`   | 注册四种面板，安排五个实例，配置两个副屏按钮。 |
| `DeviceTree.vue`   | 渲染目录，发布设备编号，标记当前选择。         |
| `DeviceInfo.vue`   | 根据本组选择显示设备编号、功率和转速。         |
| `LiveTrend.vue`    | 订阅本组的设备编号，面板可见时每秒刷新。       |
| `HistoryTrend.vue` | 订阅本组的设备编号，展示固定时段的功率。       |
| `PowerChart.vue`   | 根据传入的数据绘图，不依赖工作台。             |
| `devices.ts`       | 提供模拟设备数据和 `Device` 类型。             |

### 1. 给每个实例分组

`group()` 决定哪些面板共用标签栏，`channel` 决定哪些面板共享数据。两棵树使用同一个组件，注册时设置 `instanceMode: 'multiple'`，创建实例时分别指定 ID 和联动组。

```ts
const tree1 = group({ id: 'tree-1', type: 'tree', channel: 'A' })
const tree2 = group({ id: 'tree-2', type: 'tree', channel: 'B' })
```

| 发布者   | 联动组 | 初始选择 | 接收者          |
| -------- | ------ | -------- | --------------- |
| `tree-1` | A      | 水泵 01  | `trend`、`info` |
| `tree-2` | B      | 风机 02  | `history`       |

### 2. 设备树发布设备编号

```vue
<script setup lang="ts">
import { useDockPanel } from '@/components/DockLayout'

const { publish, selection } = useDockPanel<string>()
</script>

<template>
  <button
    :aria-pressed="selection === 'P-03'"
    @click="publish('P-03')"
  >
    水泵 03
  </button>
</template>
```

示例还通过 `params.initialId` 给每棵树指定初始设备。只有当前组没有选择时才发布初始值，刷新单个面板不会覆盖用户的选择。

### 3. 接收面板读取当前设备

```ts
import { computed } from 'vue'
import { useDockPanel } from '@/components/DockLayout'
import { devices } from './devices'

const { channel, selection } = useDockPanel<string>()
const device = computed(() => devices.find((d) => d.id === selection.value))
```

同组发布新值或本面板切组时，`selection` 自动更新。请求后端时，可以改用 `watch(selection, …, { immediate: true })`。需要处理尚未收到选择的 `undefined` 情况。详见 [useDockPanel](./api.md#面板上下文)。

### 4. 将实例弹到独立窗口

工作台默认只允许打开一个副屏。示例设置了 `:max-windows="2"`，并把以下按钮放入 `#tools` 插槽。

```vue
<template #tools>
  <button @click="desk?.popout('tree-1')">弹出设备树 1</button>
  <button @click="desk?.popout('trend')">弹出实时曲线</button>
</template>
```

`popout` 接受实例 ID，保留当前组件和组别。保存布局会保留联动组名，最近选择的设备只在本次会话内共享。需要在刷新后恢复选择时，由业务保存设备编号，再按组初始化。

[配置预设副屏](./integration.md#配置主屏和副屏) · [菜单与 API 对照表](./api.md#菜单命令对照表)
