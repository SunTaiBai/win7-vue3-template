---
title: DockLayout 拖拽操作示例
description: 分别练习拖动停靠、悬浮缩放、组合和拆分标签、组合浮窗、跨浏览器窗口拖动以及交叉点调整大小，每个示例都可以独立运行并复制源码。
---

<script setup>
import DockExample from '../.vitepress/components/DockExample.vue'
</script>

# 拖拽操作示例

每个示例都有自己的初始布局。直接拖动标题试一试，按 <kbd>Esc</kbd> 可取消本次拖动。想从头练习时，解锁后选择「布局方案 → 恢复默认布局」。

[停靠](#停靠) · [悬浮](#悬浮) · [组合](#组合标签) · [拆分](#拆分标签) · [组合浮窗](#组合和拆分浮窗) · [跨窗口拖拽](#独立窗口之间来回拖拽) · [交叉点](#交叉点调整大小)

每段源码都可以直接放到本项目的业务页面中。示例引用的设备面板在 `src/views/dock-lab/panels/`，替换 `component` 就能改用自己的组件。第一次接入可以先看[基础用法](../dock-layout.md#基础用法)。

## 停靠

「设备属性」已浮在曲线上方，标题栏显示「拖动标题停靠」。

1. 按住「设备属性」标题，向工作区右边缘拖动。面板会变为半透明，可以看清下面的曲线。
2. 等蓝色预览覆盖右半边再松手。曲线和属性会左右排列，中间出现可拖动的分隔线。

<DockExample demo="docking" title="拖动设备属性停靠到曲线右侧" :height="464">

::: code-group

<<< @/.vitepress/dock-preview/DockingDesk.vue [DockingDesk.vue]

:::

</DockExample>

`initial.windows` 中的 `dockable: true` 让浮窗等待用户选位。撤销后点「直接靠右」，可以对比 [`dock('info', 'right', 'trend')`](./api.md#方法-dock) 直接指定位置的效果。[从抽屉添加时如何选位](../dock-layout.md#从左侧添加组件)

## 悬浮

1. 点工具栏的「打开设备树」，把浮窗拖到曲线右侧。移动时内容保持不透明，靠近边缘也保留浮窗。
2. 拖右下角同时改变宽高，或拖一条边只改变一个方向。后面的曲线仍然占满工作区。

<DockExample demo="floating" title="打开、移动和缩放自由浮窗" :height="488">

::: code-group

<<< @/.vitepress/dock-preview/FloatingDesk.vue [FloatingDesk.vue]

:::

</DockExample>

`defaultMode: 'float'` 决定 [`open('tree')`](./api.md#方法-open) 首次打开的方式，`width` 和 `height` 设置初始尺寸。树是单实例，再点「打开设备树」会定位原窗口。要改为停靠，点浮窗的图钉，再拖标题选位。

## 组合标签

示例从左右两个分区开始。按住右侧「实时数据」的**标签名**，拖到左侧「设备属性」的中央。看到整块目标区域高亮后松手。

两个面板会共用一条标签栏。点击标签可切换内容，名称旁的 × 只关闭该标签，最右侧的 × 关闭整组。

<DockExample demo="merge" title="将两个停靠面板合并成标签组" :height="410">

::: code-group

<<< @/.vitepress/dock-preview/MergeDesk.vue [MergeDesk.vue]

:::

</DockExample>

`split` 创建初始分区。工具栏「合并为标签」调用 [`merge('live', 'info')`](./api.md#方法-merge)，第一个参数是要移动的实例，第二个是接收它的实例。

## 拆分标签

这个示例已经有两个标签，可以直接拆分。

1. 按住「实时数据」标签名，拖到工作区下边缘。等下半区高亮后松手。
2. 「设备属性」留在上方，「实时数据」出现在下方。撤销后拖到右边缘，可以改成左右分屏。

<DockExample demo="split" title="将标签拆到独立分区" :height="486">

::: code-group

<<< @/.vitepress/dock-preview/SplitDesk.vue [SplitDesk.vue]

:::

</DockExample>

`group('info', 'live')` 直接创建标签组。「上下分屏」调用 `dock('live', 'bottom', 'info')`。要相对当前组拆分，也可以用 [`splitTab('live', 'bottom')`](./api.md#方法-splitTab)。拖动标签栏的空白处会移动整组，要拆出单个面板请抓住标签名。

## 组合和拆分浮窗

1. 按住 <kbd>Shift</kbd>，将「设备树」的标题拖到「设备属性」浮窗的中心指示器。先松开鼠标，再松开 <kbd>Shift</kbd>。两个浮窗合为一个标签组。
2. 拖左上角的四向箭头移动整个组合。再单独拖动「设备树」标签到空白处，两个浮窗就能分别移动。
3. 再试一次，按住 <kbd>Shift</kbd> 拖到另一个浮窗的左侧指示器。这次两个面板会在同一浮窗内左右分屏。

<DockExample demo="float-group" title="组合两个浮窗，再拆出一个标签" :height="490">

::: code-group

<<< @/.vitepress/dock-preview/FloatGroupDesk.vue [FloatGroupDesk.vue]

:::

</DockExample>

`initial.windows` 放入两个不同的浮窗，每个浮窗都有自己的位置、尺寸和 `tree`。浮窗里的布局也能使用 `group` 和 `split`，下方的停靠曲线始终保留。[查看浮窗配置](./api.md#窗口配置) · [整组悬浮方法](./api.md#方法-floatGroup)

## 独立窗口之间来回拖拽

本例用 `:max-windows="2"` 允许两个副屏，默认只允许一个。需要空白或预设副屏时，参见[用 API 开副屏](./integration.md#用-api-开副屏)。

这里练习移动面板。要让一个窗口选择的设备同步到另一个窗口，请试用[双设备树联动示例](./linkage.md#在两个独立窗口之间联动)。

建议先点下方「单独运行」扩大操作空间。浏览器询问时允许本站弹窗。两个独立窗口都从**同一个示例**打开，便于在它们之间移动原组件。

1. 在设备树搜索框输入「水泵」。依次点主工作台的「弹出设备树」「弹出设备属性」，将两个浏览器窗口并排摆放。
2. **窗口 A → 窗口 B**　从 A 拖「设备树」标签到 B 的「设备属性」中央。松手后 B 出现两个标签，A 变为空工作区，保持打开。
3. **窗口 B → 窗口 A**　把 B 中的「设备树」标签拖回 A 的空白区。它会铺满 A，搜索内容仍然保留。
4. **副屏 ⇄ 主屏**　将「设备树」拖到主屏曲线左边缘，再从主屏拖回 A。练习结束后，在各副屏点「收回到工作台」。

<DockExample demo="windows" title="在主工作台和两个独立窗口之间往返拖动" :height="542">

::: code-group

<<< @/.vitepress/dock-preview/WindowDesk.vue [WindowDesk.vue]

:::

</DockExample>

::: details 在不同窗口添加同类组件，或移入原来的组件

重新开始示例，在设备树中输入「水泵」，再弹出设备树。打开主屏抽屉，选「悬浮」并勾选设备树。主屏出现一棵搜索框为空的新树，副屏的搜索内容仍是「水泵」。拖动新树的标题，确认它保持不透明。取消主屏勾选，再点「从副屏移入」，主屏会显示带原搜索内容的树，空副屏仍能接收拖动。

:::

::: details 从两个副屏中选择要移入的实例

回到初始布局，依次弹出设备树和设备属性。在设备属性所在的副屏打开抽屉，勾选添加另一棵设备树。两棵树分别搜索「水泵」和「风机」。在主屏抽屉点设备树旁的「移入」，选择「副屏 1」或「副屏 2」。主屏只会移入选中的那棵树，另一份留在原窗口。副屏编号按「副屏」菜单中的顺序排列，配置了窗口标题时也会显示标题。

:::

两个按钮分别在点击时调用 [`popout('tree')`](./api.md#方法-popout) 和 `popout('info')`。拖动时抓住面板标签即可移动一个组件，拖副屏顶栏「独立工作区」则带走全部停靠分区。[收回窗口与关闭组件的区别](../dock-layout.md#独立窗口与跨窗口拖动)

## 交叉点调整大小

1. 把指针放在四个面板中央的小圆点上，向右下方拖动。左列变宽，上排变高，右列和下排相应缩小。四块面板会实时显示内容区的宽高。
2. 双击中央交叉点均分四块区域。再单独拖动上排的竖线，让它和下排错开，横线上就会出现两个 T 字交点。
3. 斜向拖动其中一个 T 字交点，观察哪一排的列宽改变，以及上下两排的高度如何一起变化。

<DockExample demo="joint" title="拖动十字和 T 字交叉点，查看各区实时尺寸" :height="476">

::: code-group

<<< @/.vitepress/dock-preview/JointDesk.vue [JointDesk.vue]

<<< @/.vitepress/dock-preview/SizePanel.vue [SizePanel.vue]

:::

</DockExample>

`JointDesk.vue` 用两次横向 `split` 生成两排，再用纵向 `split` 组合。两排采用相同的初始比例，竖线就会对齐。`SizePanel.vue` 从 `useDockPanel()` 读取 [`size`](./api.md#上下文成员-size)，显示的是扣除标题栏后的内容区尺寸。需要用按钮均分分区时可调用 [`equalize()`](./api.md#方法-equalize)。

[返回接入指南](../dock-layout.md) · [查询工作台方法](./api.md#工作台方法)
