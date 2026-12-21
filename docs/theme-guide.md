---
title: 主题调试与发布
description: 在主题实验室调整暗色表单、按钮和下拉渐变，判断配置优先级并交付项目默认主题。
---

# 主题调试与发布

先[打开主题实验室](./theme/lab.md)，左侧改变量，右侧看实际组件。要查字段、参数或返回值，直接跳到[主题 API](./theme/api.md)。给业务页面接入主题请看[页面示例](./theme.md)。

| 你要做什么                       | 从哪里开始                   |
| -------------------------------- | ---------------------------- |
| 调暗色输入框、日期框或下拉框边框 | [深色表单边框](#borders)     |
| 改按钮、下拉选项的方向和交互颜色 | [渐变与交互状态](#gradients) |
| 让新用户打开系统就看到这套外观   | [导出并打包](#publish)       |
| 只改某套皮肤，或新增一套         | [手写皮肤](#preset)          |
| 改完看不到效果、刷新后被覆盖     | [按现象排查](#diagnose)      |

## 选择调试环境 {#environment}

- **文档内试调**。运行 `npm run docs:dev`，在文档首页打开「主题实验室」。这里运行真实的项目组件，使用独立的内存偏好。刷新、离开页面前请先导出。文档顶部的外观开关只控制文档。
- **验证业务效果**。运行 `npm run dev`，在业务工作台进入 `/theme`。默认会记住当前站点的个人选择。要验证某个布局自己的主题，进入该布局的偏好面板操作，参见[布局独立主题](./layout/preferences.md)。

左侧「基础设置」控制皮肤、模式、主色、圆角、字号和密度。「项目样式」提供项目语义色与组件增强。「Naive UI」可以修改组件库变量。后两页只编辑当前明暗模式，同一模式的所有皮肤共享这些修改。选择「系统」时看面板文字确认当前实际模式。

::: tip 搜索框有两个
左侧搜变量，支持 `n-input.border`、`Input.border` 和 `输入框 边框`。右侧先切到「Naive UI 组件」，再搜 `NInput` 或 `输入框` 找示例。左侧无结果时，检查是否选错页签、限定了分组或勾选了「仅已修改」。
:::

## 深色表单边框 {#borders}

1. 选择「深色」，右侧选「Naive UI 组件 → 表单输入」。同时观察普通输入框、带错误提示的输入框、下拉框和日期框。
2. 左侧选「项目样式」，搜索 `project.border`，将 `border` 改为 `#64748B`，按回车。普通表单边框和使用项目边框的卡片一起变化，错误边框仍显示错误色。
3. 切到「Naive UI」，搜索 `n-date-picker 边框`。在「日期选择 DatePicker / 输入框 Input」中把 `border` 改为 `2px solid #38BDF8`。此时只改日期输入框，时间输入框继续继承。
4. 点该行的「还原」，确认日期框重新跟随项目。要撤销第 2 步，回到「项目样式」还原 `border`。

| 想改哪里                 | 左侧搜索路径                                                                                       | 输入内容                          |
| ------------------------ | -------------------------------------------------------------------------------------------------- | --------------------------------- |
| 所有使用项目边框的区域   | 项目样式 · `project.border`                                                                        | 六位 HEX                          |
| 组件库公共边框           | Naive UI · `common.borderColor`                                                                    | 颜色                              |
| 输入框及复用它的控件     | `Input.border`                                                                                     | `1px solid #64748B`               |
| 禁用输入框、组合标签     | `Input.borderDisabled`、`Input.groupLabelBorder`                                                   | 完整边框                          |
| 悬停、聚焦和焦点光晕     | `Input.borderHover`、`Input.borderFocus`、`Input.boxShadowFocus`                                   | 前两项填边框，光晕填阴影或 `none` |
| 单独调整数字、日期、时间 | `InputNumber.peers.Input.border`、`DatePicker.peers.Input.border`、`TimePicker.peers.Input.border` | 完整边框                          |
| 下拉、级联、树选择       | `Select.peers.InternalSelection.border`，将首段换为 `Cascader` 或 `TreeSelect` 可单独调整          | 完整边框                          |
| 穿梭框                   | `Transfer.borderColor`、`LegacyTransfer.borderColor`                                               | 颜色                              |

`peers` 表示组件内部使用的子组件。`Input.border` 搜索结果中的 `borderRadius` 是圆角，常态边框要找名为 `border` 的那一行。显式填写 `none` 或透明色会保留。开关、评分等本身没有外框的控件保持原样。

## 渐变与交互状态 {#gradients}

右侧选「自定义组件」，左侧选「项目样式」。点色块在纯色和渐变之间切换，也可以粘贴以下值后按回车或移开焦点。

| 搜索                             | 试填值                                      | 如何确认                               |
| -------------------------------- | ------------------------------------------- | -------------------------------------- |
| `button.primary.background`      | `linear-gradient(180deg, #2563EB, #172554)` | 主要按钮上亮下暗，其余六种按钮保持原色 |
| `button.success.hoverBackground` | `#166534`                                   | 鼠标进入成功按钮后变为纯色             |
| `selectedBackground`             | `linear-gradient(180deg, #DBEAFE, #BFDBFE)` | 浅色下选中一项，再次展开下拉菜单       |
| `pendingBackground`              | `linear-gradient(90deg, #F1F5F9, #DBEAFE)`  | 鼠标或方向键移到未选中的选项           |

`90deg` 从左到右，`180deg` 从上到下。选中背景优先于高亮。渐变只用于支持它的项目背景，Naive UI 的颜色字段填纯色。要验证禁用、幽灵、文字按钮或弹窗中的下拉框，参见[组件接入](./theme.md#新页面的组件接入)。

## 导出并打包 {#publish}

两类配置分别保存。只修改其中一类时，只替换对应文件。

| 面板操作                       | 保存到                                           | 包含什么                                                 |
| ------------------------------ | ------------------------------------------------ | -------------------------------------------------------- |
| 基础设置 → 复制主题默认值      | `src/config/theme.ts` 两条「主题默认值」标记之间 | 六项基础偏好，保留原有 `heights` 和 `persist`            |
| 项目样式或 Naive UI → 导出变量 | `src/config/themes/variables.json` 全文          | 浅色、深色的项目与原生变量，包含已打包的覆盖以及本次修改 |

**先做一次回读。** 在文档实验室导出后刷新，点「导入」选择刚才的 JSON。确认后会替换两种模式的本地高级设置，基础设置保持不变。只支持本项目格式，文件上限 1 MB。导入不会写入源码。内网剪贴板不可用时，可在面板展开的文本框中手动复制六行。

保存到项目后运行以下命令。使用新的隐私窗口访问预览地址，检查默认外观、两种模式、下拉高亮和表格选中行。已有用户修改过的字段会继续使用个人值。

```sh
npm run check
npm run build
npm run preview
```

::: warning 还原的范围
单项「还原」清除该项个人值。「还原本模式」清除当前模式的项目样式和 Naive UI 个人值。「恢复默认」还会重置基础偏好和另一模式，范围限当前主题作用域。已经写进 `variables.json` 的值仍会生效，要取消它需删除对应键并重新构建。
:::

## 手写皮肤 {#preset}

所有皮肤共用的组件改 `src/config/themes/common.ts`。只改一套时，编辑对应皮肤的 `components`、`light` 或 `dark`。同一对象内已有相同字段时合并内容。完整可用字段见[配置 API](./theme/api.md#styles)。

以下示例新增青色皮肤，同时为深色模式单独设置边框。新增文件 `src/config/themes/cyan.ts`。

```ts
import { defineTheme } from '../../core/theme/define'

export default defineTheme({
  name: '青色',
  primary: '#0891B2',
  components: {
    button: { primary: { background: 'linear-gradient(110deg, #115E59, #0F766E)' } },
  },
  light: {
    components: { dataTable: { headerBackground: '#CCFBF1' } },
  },
  dark: {
    border: '#416571',
    components: { select: { selectedBackground: '#16404B' } },
  },
})
```

在 `src/config/themes/index.ts` 导入 `cyan`，在已有注册表末尾追加它。保留其他皮肤及其导入。

```ts
import cyan from './cyan'

// 用这一行替换原来的注册表声明
export const presets = Object.freeze({ blue, green, purple, orange, industrial, cyan })
```

重启开发服务后检查「预设主题」是否出现青色。设为默认时还需在 `theme.ts` 中设置 `preset: 'cyan'` 和 `primaryColor: null`。发布后改显示名称只改 `name`，注册键用于保存偏好。

## 按现象排查 {#diagnose}

| 现象                     | 先检查                                        | 再处理                                                                           |
| ------------------------ | --------------------------------------------- | -------------------------------------------------------------------------------- |
| 改公共配置只有蓝色不生效 | `blue.ts` 是否写了同名字段                    | 删除皮肤中的固定值，再按[覆盖顺序](./theme/api.md#priority)检查高级变量          |
| 主色变了，按钮没变       | 按钮是否指定了背景、类型或 `color`            | 检查 `Button.colorPrimary` 等原生状态值，清除不需要的覆盖                        |
| 下拉仍是纯色或方向不对   | 是否看的是已选项，是否改了当前模式            | 排查 `Select.peers.InternalSelectMenu.optionColorActive` 和 `optionColorPending` |
| 改圆角滑块后按钮不动     | `button.radius` 或 `setComponents` 已固定圆角 | 还原对应字段，检查 `Button.borderRadiusMedium`                                   |
| 全局改好了，工业页仍不同 | 工业布局默认使用独立主题                      | 检查[布局主题作用域](./layout/preferences.md)及该模式的个人值                    |
| 刷新后恢复旧值           | 区分文档试调、业务持久化和打包默认值          | 新隐私窗口验证，按需重置当前作用域，不要清空整个站点                             |
