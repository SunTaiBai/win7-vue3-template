---
title: DockLayout 联动组与独立窗口
description: 通过两棵设备树分别驱动实时曲线、设备属性和历史趋势，练习在主工作台与两个独立浏览器窗口之间同步设备选择。
---

<script setup>
import DockExample from '../.vitepress/components/DockExample.vue'
</script>

# 联动组与独立窗口

联动组让同一个工作台里的多个面板共享最近一次选择。示例中，上排属于 **A 组**，设备树 1 控制实时曲线和设备属性。下排属于 **B 组**，设备树 2 单独控制历史趋势。

## 两棵设备树分别控制面板

1. 在上排设备树 1 点「水泵 03」。实时曲线和设备属性同时切到「水泵 03」，设备编号变为 `P-03`。下排的历史趋势仍然显示「风机 02」。
2. 在下排设备树 2 点「风机 01」。只有历史趋势切换设备，上排仍然显示「水泵 03」。

<DockExample demo="linkage" title="双设备树分组联动与跨窗口同步" :height="740">

::: code-group

<<< @/.vitepress/dock-preview/linkage/LinkedDesk.vue [LinkedDesk.vue]

<<< @/.vitepress/dock-preview/linkage/DeviceTree.vue [DeviceTree.vue]

<<< @/.vitepress/dock-preview/linkage/DeviceView.vue [DeviceView.vue]

<<< @/.vitepress/dock-preview/linkage/devices.ts [devices.ts]

:::

</DockExample>

曲线使用模拟功率数据。实时曲线每秒更新一次，历史趋势展示固定时段。验证分组时，看各面板的**组名、设备名称和编号**，实时曲线本身会持续滚动。

## 在两个独立窗口之间联动

可以在上方示例里直接操作，也可以先点「单独运行」。请从同一个工作台弹出两个窗口。浏览器询问时，允许本站打开弹窗。

1. 点工具栏的「弹出设备树 1」，再回到主工作台点「弹出实时曲线」。将两个窗口并排摆放，主工作台仍保留设备属性、设备树 2 和历史趋势。
2. 在设备树窗口点「水泵 02」。另一个窗口中的实时曲线立即切换到「水泵 02」，主工作台的属性也显示 `P-02`。
3. 回到主工作台，在设备树 2 点「风机 02」。检查历史趋势已跟随切换，独立窗口里的实时曲线仍显示「水泵 02」。
4. 在两个独立窗口分别点「收回到工作台」，已选设备会保留。也可直接[跨窗口拖回标签](./drag.md#独立窗口之间来回拖拽)。

### 运行时换组

右键「实时曲线」标签，选择「联动组 → B」。曲线会立即读取设备树 2 最近选择的设备。再点设备树 2 的「水泵 03」，观察实时曲线和历史趋势一起切换。设备属性仍然属于 A 组。

这个操作在独立窗口中也有效。切回 A 组可以恢复原来的联动关系。切到尚未选择设备的 C 或 D 组时，面板会提示「等待同组选择设备」。

## 接入自己的业务页面

展开示例下方的「查看代码」，将四个文件放在同一目录，用 `LinkedDesk.vue` 作为页面入口。示例只依赖项目中的 `DockLayout` 和 Vue。

| 文件             | 负责的功能                                                                 |
| ---------------- | -------------------------------------------------------------------------- |
| `LinkedDesk.vue` | 注册面板、创建两棵设备树实例、配置各自的联动组，并通过工具栏打开独立窗口。 |
| `DeviceTree.vue` | 点击设备时发布设备编号，并用当前组的选择高亮树节点。                       |
| `DeviceView.vue` | 根据当前选择展示实时曲线、设备属性或历史趋势。                             |
| `devices.ts`     | 提供示例设备目录。实际接入时可替换为业务数据。                             |

### 1. 给每个实例分组

设备树注册一次，设置 `multiple: true` 后即可创建不同的实例。`type` 指向注册项，`id` 在工作台中唯一，`channel` 决定数据发往哪一组。未指定 `channel` 时默认属于 A 组。

| 实例 ID         | 业务组件           | 初始联动组 | 初始选择     |
| --------------- | ------------------ | ---------- | ------------ |
| `tree-1`        | 设备树 1           | A          | 水泵 01      |
| `trend`、`info` | 实时曲线、设备属性 | A          | 跟随设备树 1 |
| `tree-2`        | 设备树 2           | B          | 风机 02      |
| `history`       | 历史趋势           | B          | 跟随设备树 2 |

`group()` 决定哪些面板共用标签栏。`channel` 决定哪些面板共享选择。可以把同一组的面板拆到不同窗口，也可以让同一个标签栏里的两个面板跟随不同设备树。

### 2. 设备树发布设备编号

```vue
<script setup lang="ts">
import { useDockPanel } from '@/components/DockLayout'

const { publish, selection } = useDockPanel()
</script>

<template>
  <button
    type="button"
    :aria-pressed="selection === 'P-03'"
    @click="publish('P-03')"
  >
    水泵 03
  </button>
</template>
```

`publish()` 自动使用当前实例的联动组。示例中的 `initialId` 只在该组尚无选择时发布，刷新单个面板不会覆盖已有选择。

### 3. 接收面板读取当前设备

```ts
import { computed } from 'vue'

import { useDockPanel } from '@/components/DockLayout'

import { devices } from './devices'

const { selection } = useDockPanel()
const device = computed(() => devices.find((d) => d.id === selection.value))
```

切换联动组或选择新设备时，`selection` 都会变化。需要请求后端时，可以改用 `watch(selection, …, { immediate: true })`，这样即使面板稍后打开，也能立即加载当前设备。更多接口见 [useDockPanel](./api.md#面板上下文)。

### 4. 将实例弹到独立窗口

本例显式开启 `context-menu` 并设置 `:max-windows="2"`。业务代码也能通过 `desk.value?.setChannel('trend', 'B')` 改变曲线所属组。参见[菜单与 API 对照表](./api.md#菜单命令对照表)。

在用户点击按钮时调用 `desk?.popout('tree-1')` 和 `desk?.popout('trend')`，参数是实例 ID。主工作台和它弹出的窗口共用同一份联动数据，无需再转发消息。

**联动范围**　每个工作台独立维护各组的最新值。两次「单独运行」创建的是两个工作台，即使组名相同也不会互通。保存布局可以保留组别，设备选择只保存在当前会话中。刷新整个页面后，本示例会重新使用初始设备。

[返回使用指南](../dock-layout.md#让面板联动) · [练习独立窗口之间来回拖拽](./drag.md#独立窗口之间来回拖拽)
