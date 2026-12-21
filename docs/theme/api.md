---
title: 主题配置与 API
description: 查询主题配置字段、覆盖顺序、useTheme 方法、表格行样式、颜色令牌和高级变量格式。
---

# 主题配置与 API

要在浏览器里找变量，请打开[主题实验室](./lab.md)。这里列出项目维护的配置和公开接口。Naive UI 的字段随组件库和明暗模式变化，在实验室「Naive UI」页签按组件名搜索即可查看当前值和中文说明。

## 文件与职责

| 入口                               | 用途                             | 写法                   |
| ---------------------------------- | -------------------------------- | ---------------------- |
| `src/config/theme.ts`              | 初始选择、密度高度、持久化       | `defineThemeConfig`    |
| `src/config/themes/common.ts`      | 所有皮肤的公共差异               | `defineCommonTheme`    |
| `src/config/themes/<皮肤键>.ts`    | 单套皮肤的名称、主色和样式       | `defineTheme`          |
| `src/config/themes/index.ts`       | 注册皮肤，决定面板顺序           | `presets`              |
| `src/config/themes/variables.json` | 实验室导出的明暗模式覆盖         | [高级变量格式](#edits) |
| `@/core`                           | 业务页面读写主题、接入表格和图表 | [useTheme](#use-theme) |

配置文件从 `src/core/theme/define.ts` 用相对路径导入定义函数，避免公共入口反向引入配置。旧版 `theme.ts` 中的 `components`、`light`、`dark` 可按原层级迁到 `common.ts`。

## 默认配置 ThemeConfig {#config}

`defineThemeConfig(config)` 校验初始设置。下表列出仓库的起始值，实际值以 `src/config/theme.ts` 为准。

| 字段           | 可用值                                                              | 起始值                                   |
| -------------- | ------------------------------------------------------------------- | ---------------------------------------- |
| `preset`       | 注册键 `blue`、`green`、`purple`、`orange`、`industrial` 或新增的键 | `'blue'`                                 |
| `mode`         | `'light'`、`'dark'`、`'system'`                                     | `'system'`                               |
| `primaryColor` | 可选，六位 HEX 字符串。省略或 `null` 使用皮肤主色                   | `null`                                   |
| `radius`       | 0 至 18 的整数，单位 px                                             | `6`                                      |
| `fontSize`     | 12 至 20 的整数，单位 px                                            | `14`                                     |
| `density`      | `'compact'`、`'medium'`、`'loose'`                                  | `'medium'`                               |
| `heights`      | 三个密度键各对应一个不小于 20 的整数，单位 px                       | `{ compact: 30, medium: 36, loose: 44 }` |
| `persist`      | 是否读取和保存个人主题偏好                                          | `true`                                   |

`theme.ts` 默认导出配置，具名导出 `defaults` 作为初始偏好。`defaults` 包含版本和六项基础设置，尺寸映射和持久化策略留在配置中。

## 皮肤与组件 ThemeStyles {#styles}

`defineCommonTheme` 接收可选的 `components`、`light` 和 `dark`。`defineTheme` 还要求 `name`（面板名称）和 `primary`（六位 HEX 主色）。`components` 对两种模式生效，`light.components` 和 `dark.components` 仅对各自模式生效。[新增皮肤示例](../theme-guide.md#preset)

### 模式颜色 ModeStyles

下列颜色填 `#RRGGBB`。只写需要改变的字段。比如 `dark.border` 修改当前皮肤的深色边框。

| 字段                                  | 作用                           |
| ------------------------------------- | ------------------------------ |
| `background`、`surface`、`elevated`   | 首屏和页面背景、普通容器、浮层 |
| `text`、`secondary`、`disabled`       | 正文、辅助说明、禁用文字       |
| `border`、`divider`                   | 常规边框、内容分隔线           |
| `hover`、`selected`                   | 悬停和选中底色                 |
| `success`、`warning`、`error`、`info` | 成功、警告、错误、信息色       |

### 组件字段 ComponentStyles

路径相对于 `components`。配置文件的圆角是 0 至 18 的整数，未设置时跟随全局。普通颜色填六位 HEX。支持渐变的背景可填 `linear-gradient(180deg, #2563EB, #172554)`，使用至少两个六位 HEX 色标，角度可省略。不接受百分比色标或 `rgba()` 色标。

| 路径                                                                  | 说明                                                                    |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `button.radius`                                                       | 共用按钮圆角                                                            |
| `button.<type>.background`                                            | 实心按钮常态和聚焦背景，可渐变                                          |
| `button.<type>.hoverBackground`、`pressedBackground`                  | 同一类型的悬停、按下背景，可渐变。省略时从常态背景推导                  |
| `input.radius`、`input.focusBorder`                                   | 输入框圆角、聚焦边框色。常态边框见[深色表单](../theme-guide.md#borders) |
| `select.radius`                                                       | 选择框圆角                                                              |
| `select.selectedBackground`、`select.pendingBackground`               | 已选项、鼠标或键盘高亮项背景，可渐变                                    |
| `dataTable.headerBackground`                                          | 表头底色，自动计算文字颜色                                              |
| `dataTable.rowStriped`、`dataTable.rowHover`、`dataTable.rowSelected` | 斑马纹、悬停行和选中行底色。选中行需绑定 [useTableTheme](#table)        |
| `modal.background`                                                    | 弹窗及其中的表格底色                                                    |
| `menu.activeBackground`                                               | 当前菜单项背景，横向菜单需[绑定节点样式](../theme.md#新页面的组件接入)  |

`<type>` 取 `default`、`primary`、`info`、`success`、`warning`、`error`、`tertiary`。旧写法 `button.background` 等三个平铺背景只影响 `primary`，同一层优先采用 `button.primary` 下的同名字段。

## 同一字段的覆盖顺序 {#priority}

按下列顺序查找，越靠后的同名配置优先。某一层只修改按钮的按下色时，其余状态继续继承或推导。

1. **项目样式**。内置值 → 公共 `components` → 公共当前模式 → 皮肤 `components` → 皮肤当前模式 → 高级变量中的 `project.*`。
2. **个人组件偏好**。`setComponents` 只覆盖按钮圆角和表头底色。它不修改配置文件，也不属于高级变量导出。
3. **组件库适配**。项目令牌生成 Naive UI 覆盖值，再应用高级变量中的原生字段。`common` 只影响仍引用该公共值的组件。深色表单先取公共边框，已单独设置的组件值优先，复合控件还可以用 `peers` 单独调整。
4. **组件实例**。页面显式传入的 `theme-overrides`、`color` 或样式也会影响该实例。检查最终效果时对照具体状态和 DOM 元素。

高级变量的每条路径均先读 `variables.json`，再读当前作用域的个人值。切换皮肤不会清除高级变量。原生 `Button.colorPrimary`、`Select.peers.InternalSelectMenu.optionColorActive` 等显式纯色会替换相应状态的渐变。

## 高级变量 ThemeEdits {#edits}

`light` 和 `dark` 均可省略。每组用完整路径作键，**值一律是字符串**。空对象 `{}` 表示没有打包覆盖。项目圆角填数字字符串，原生 CSS 长度保留单位。

```json
{
  "light": {
    "project.components.button.radius": "8",
    "project.components.select.selectedBackground": "linear-gradient(180deg, #DBEAFE, #BFDBFE)"
  },
  "dark": {
    "project.border": "#64748B",
    "Input.borderDisabled": "1px solid #475569",
    "DatePicker.peers.Input.border": "1px solid #38BDF8"
  }
}
```

实验室导入按目标模式核对路径和值，校验失败不替换原设置。文件须使用项目导出结构。直接写 `variables.json` 或调用 `setEdits` 不经过面板的完整字段清单校验，优先使用实验室导出的路径。修改全局颜色时使用可解析的颜色值，避免传入 `var(...)`。

## useTheme() {#use-theme}

在组件 `setup` 中从 `@/core` 导入。读取当前生效的主题作用域。下列状态为计算属性，脚本里通过 `.value` 访问，模板中可直接使用。

| 返回值        | 内容                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `preferences` | 补齐默认值的只读 `ThemePreferences`，包括 `version: 1`、六项偏好以及可选的 `components`、`edits` |
| `dark`        | 实际是否为深色。`mode` 为 `system` 时随系统变化                                                  |
| `tokens`      | 已计算的 `ThemeTokens`，包含颜色、尺寸、组件和当前模式的有效高级变量                             |

### 修改方法

方法返回 `void`。个人偏好写入时会筛选有效字段。不要依赖传入越界值来重置设置。

| 调用                                                         | 行为                                                                     |
| ------------------------------------------------------------ | ------------------------------------------------------------------------ |
| `setMode('dark')`                                            | 选择模式，参数范围同 `mode`                                              |
| `setPreset('green')`                                         | 选择注册皮肤，移除个人自定义主色，使用皮肤原色                           |
| `setPrimaryColor('#0891B2')`                                 | 设置主色，传 `null` 恢复当前皮肤原色                                     |
| `setRadius(8)`、`setFontSize(16)`、`setDensity('compact')`   | 分别修改圆角、字号和密度，范围同[默认配置](#config)                      |
| `setComponents({ buttonRadius: 8, tableHeader: '#DBEAFE' })` | 非空对象按键合并，只支持这两个键。无参数或 `{}` 清空这两项个人覆盖       |
| `resetComponent('tableHeader')`                              | 只清除指定字段，也可传 `'buttonRadius'`                                  |
| `setEdits(edits)`                                            | **整体替换**个人高级变量。传 `undefined` 清除两个模式的个人高级值        |
| `resetTheme()`                                               | 清除当前作用域的个人主题，恢复该作用域默认值。不会重置其他布局和源码配置 |

### 只更新一个高级变量

从 `preferences.value.edits` 复制两层。直接把单个字段传给 `setEdits` 会丢掉其他个人修改。`tokens.value.edits` 含打包默认值且只有当前模式，不适合写回。

```ts
import { useTheme } from '@/core'

const { preferences, setEdits } = useTheme()

function updateDarkBorder(color?: string) {
  const current = preferences.value.edits
  const dark = { ...current?.dark }
  if (color === undefined) delete dark['project.border']
  else dark['project.border'] = color
  setEdits({ ...current, dark })
}

updateDarkBorder('#64748B')
```

调用 `updateDarkBorder('#64748B')` 设置深色边框，调用 `updateDarkBorder()` 恢复继承。浅色模式下需要切换到深色才能看到效果。

## ThemeTokens 与公共工具 {#tokens}

| 表达式                                      | 结果                                                                                                        |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `tokens.value.colors`                       | 语义色。配置中的 `text` 对应 `foreground`，`border` 对应 `default`。`primary` 是主色，`accent` 用于强调文字 |
| `tokens.value.scale[500]`                   | 主色原值，色阶范围 50 到 950                                                                                |
| `tokens.value.radius`、`fontSize`、`height` | 当前圆角、字号和密度高度，单位 px                                                                           |
| `tokens.value.borderWidth`、`duration`      | 数值，单位分别为 px 和 ms                                                                                   |
| `tokens.value.components`                   | 解析后的组件值，如 `buttons.primary.normal.image`、`selectGradient`、`header`、`rowSelected`                |
| `chartColors(tokens.value)`                 | 主色、成功、警告、错误组成的只读颜色数组，建议放在 `computed` 中                                            |
| `formatThemeDefaults(preferences.value)`    | 可粘贴到 `theme.ts` 标记之间的六行文本，不包含高级变量                                                      |
| `presets`、`limits`、`buttonTypes`          | 已注册皮肤、圆角和字号范围、按钮类型列表                                                                    |

以上工具与 `ModeSwitch` 组件都从 `@/core` 导入。该入口还导出类型 `ThemePreferences`、`ThemeTokens`、`ButtonType`。

## useTableTheme(checked) {#table}

`checked` 接受保存选中键数组的只读或可写 Ref。返回 `rowProps(row)`，绑定到 `NDataTable` 的 `row-props`。默认读取 `row.key`，选中行优先于悬停和斑马纹。使用其他主键时，将同一字段同时用于 `row-key` 和 `rowProps({ key: row.id })`。见[可复制的表格示例](../theme.md#table-example)。
