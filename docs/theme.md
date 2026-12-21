---
title: 主题接入与扩展
description: 在业务页使用主题令牌，接入按钮、表格、菜单和图表，理解主题作用域、首屏及组件适配。
---

# 主题接入与扩展

业务页面从 `@/core` 导入 `useTheme`。页面已经位于 `AppProvider` 下，切换模式或皮肤时，Naive UI 和根节点 CSS 变量会一起更新。只想调整默认外观，请先看[调试与发布](./theme-guide.md)。配置类型和方法参数见[主题 API](./theme/api.md)。

## 新页面的组件接入

### 读取当前主题

下面的卡片会响应模式、密度和主色变化。脚本中用 `computed` 读取令牌，避免只在初始化时记录一次颜色。

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { NButton } from 'naive-ui'
import { chartColors, ModeSwitch, useTheme } from '@/core'

const { dark, tokens, setMode } = useTheme()
const series = computed(() => chartColors(tokens.value))
</script>

<template>
  <section class="rounded-control border border-default bg-surface p-4 text-foreground">
    <ModeSwitch />
    <p>{{ dark ? '深色' : '浅色' }} · 标准控件高度 {{ tokens.height }} px</p>
    <p :style="{ borderLeft: '4px solid ' + series[0], paddingLeft: '8px' }">
      图表主色 {{ series[0] }}
    </p>
    <NButton
      type="primary"
      @click="setMode('system')"
      >跟随系统</NButton
    >
  </section>
</template>
```

已有工具类优先使用 `bg-surface`、`text-foreground`、`text-secondary`、`border-default` 和 `text-accent`。需要自己写 CSS 时，颜色变量保存的是空格分隔的 RGB 通道，尺寸变量已经带单位。

```css
.status {
  color: rgb(var(--color-accent));
  background: rgb(var(--color-primary) / 0.12);
  border: var(--border-width) solid rgb(var(--color-default));
  border-radius: var(--radius);
  min-height: var(--height);
  transition: background-color var(--duration);
}
```

`tokens.value.colors.primary` 能拿到完整颜色字符串，适合传给图表。图表实例需要在颜色变化时更新配置。`--primary-500` 表示同一主色的 RGB 通道，`--primary-50` 至 `--primary-950` 是对应色阶。

### 按钮、输入与下拉

- **实心按钮**直接使用 `<NButton type="success">保存</NButton>`。`type="tertiary"` 是独立类型，布尔属性 `tertiary` 是弱化样式。文字、幽灵、弱化、禁用和显式指定 `color` 的按钮保留组件自身表现。
- **普通表单**默认继承主题。深色输入框与卡片可能同底色，先查[边框变量](./theme-guide.md#borders)。实例显式关闭 `bordered` 时，改颜色无法让边框出现。
- **下拉选项**对 `NSelect` 自动生效，包括弹窗里的下拉菜单，无需另加 `theme-options` 类名。`pendingBackground` 对应鼠标或键盘高亮，`selectedBackground` 对应已选项。输入框本身的边框和弹出菜单的选项背景分别配置。

### 表格勾选行 {#table-example}

让 `v-model:checked-row-keys` 和 `useTableTheme` 使用同一个响应式数组。勾选后移入、移出该行，再取消勾选，观察背景从选中色恢复为悬停或斑马纹。

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { NDataTable, type DataTableColumns, type DataTableRowKey } from 'naive-ui'
import { useTableTheme } from '@/core'

type Row = { key: number; name: string }
const rows: Row[] = [
  { key: 1, name: '水泵' },
  { key: 2, name: '风机' },
]
const columns: DataTableColumns<Row> = [{ type: 'selection' }, { title: '设备', key: 'name' }]
const checked = ref<DataTableRowKey[]>([1])
const rowProps = useTableTheme(checked)
</script>

<template>
  <NDataTable
    v-model:checked-row-keys="checked"
    :columns="columns"
    :data="rows"
    :row-props="rowProps"
    striped
  />
</template>
```

如果主键叫 `id`，将 `:row-key="row => row.id"` 和 `:row-props="row => rowProps({ key: row.id })"` 一起传入。完整示例在 `src/views/theme/components/PreviewTable.vue`。

### 横向菜单

纵向菜单自动读取当前项背景。横向菜单需要在 `NMenu` 上绑定节点样式。以下片段假设 `tab` 是选中的键，`menu` 是页面已有的选项。未配置 `menu.activeBackground` 时，横向菜单当前项背景为透明。

```vue
<NMenu
  v-model:value="tab"
  mode="horizontal"
  :options="menu"
  :node-props="(option) => ({ class: option.key === tab ? 'bg-[var(--menu-active)]' : '' })"
/>
```

## 全局和布局主题 {#scope}

`useTheme()` 读写当前生效的作用域。普通页面默认跟随全局。工业模式默认使用独立主题，进入时按项目默认、布局映射、个人偏好依次合并。多个独立布局同时挂载时，最近进入的优先。离开后恢复前一个作用域。

| 要验证的效果           | 应在哪里操作                                                               |
| ---------------------- | -------------------------------------------------------------------------- |
| 新用户的全局外观       | 在新隐私窗口进入业务工作台或 `/theme`                                      |
| 工业布局用户的个人外观 | 打开工业布局自己的偏好面板，切换后离开再进入                               |
| 改动是否可以交付       | 在[文档实验室](./theme/lab.md)试调并导出，保存到配置文件后重新构建业务应用 |

布局入口、`theme: false`、模式映射和面板权限见[布局偏好与主题](./layout/preferences.md)。布局草稿和个人主题分开存储，重置其中一项不会清空另一项。

## 偏好与迁移

- 全局主题使用 `localStorage` 的 `jsj:theme`，工业布局默认使用 `jsj:theme:layout:industrial`。新用户只改圆角时，记录示例为 `{"version":1,"radius":8}`。未改动的字段会跟随将来的项目默认值。
- 旧版完整 v1 记录会保留有效字段。v0 中的 `dark` 和 `color` 会迁移为 `mode`、`primaryColor`，下次修改时保存为 v1。读取损坏的 JSON 会回退到默认值，遇到未知版本时不会覆盖记录。
- `persist: false` 时，刷新恢复配置值。停用期间不会读取或删除原有记录，重新启用后原记录仍在。存储不可用时仍可在内存中换肤。
- 需要重置时，在目标作用域调用 `resetTheme()`。如果只想撤销表头或按钮圆角，使用 [resetComponent](./theme/api.md#use-theme)。不要使用 `localStorage.clear()` 清除其他业务数据。

## 配置与运行流程

| 环节       | 入口                                                                   | 维护时检查                                                                                 |
| ---------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 首次绘制   | `build/firstPaint.ts`、`src/core/theme/first.ts`                       | 挂载前同步背景、`.dark` 和 `color-scheme`。严格 CSP 站点需允许相应内联脚本                 |
| 解析偏好   | `src/core/stores/theme.ts`、`src/core/theme/preferences.ts`            | 只保存有效个人字段，读取时补默认值，按作用域隔离                                           |
| 生成令牌   | `src/core/theme/tokens/`                                               | `scheme.ts` 合并模式和皮肤，`semantic.ts` 生成色阶与语义色，`components.ts` 计算各组件状态 |
| 写入页面   | `src/core/theme/install.ts`、`adapters/css.ts`                         | `applyTheme` 清理失效的 CSS 变量并更新当前根节点                                           |
| 适配组件库 | `src/core/providers/AppProvider.vue`、`src/core/theme/adapters/naive/` | 组件库明暗主题与项目令牌来自同一次解析                                                     |
| 编辑与导出 | `src/components/theme/`、`src/core/theme/edits.ts`                     | `variables.ts` 生成字段，`labels.ts` 提供中文说明，导出包含两个模式                        |

主题实验室的业务入口为 `src/views/theme/index.vue`。文档从 `docs/.vitepress/theme-preview/main.ts` 复用该页面，在独立窗口关闭主题持久化。静态部署时整体复制 `docs/.vitepress/dist`，保留 `theme-preview`、`layout-preview` 和字体资源。

### 令牌如何计算

`scale[500]` 为当前主色。浅色阶向白色混合，深色阶向黑色混合。主色的悬停、按下状态分别向可读前景色混入浅色模式的 14%、27% 或深色模式的 21%、36%。`accent` 按 5% 步长调整到与容器有足够对比度。渐变按钮会比较各色标的文字对比度，自定义色标跨度很大时仍需目视检查。

### 局部预览与扩展

只需在内存中计算草稿时使用 `resolveTheme`。第三个参数允许临时注册皮肤，避免修改全局注册表。以下函数应传入独立容器，不能把业务页根节点当作预览容器。

```ts
import { defaults } from '@/config/theme'
import { defineTheme, presets, resolveTheme } from '@/core/theme'
import { toCssVariables } from '@/core/theme/adapters/css'
import { createNaiveTheme } from '@/core/theme/adapters/naive'
import { applyTheme } from '@/core/theme/apply'

export function preview(root: HTMLElement) {
  const draft = defineTheme({ name: '预览', primary: '#0891B2' })
  const { tokens, dark } = resolveTheme(
    { ...defaults, preset: 'draft', mode: 'dark', primaryColor: null },
    false,
    { ...presets, draft },
  )
  applyTheme(root, toCssVariables(tokens))
  return { dark, overrides: createNaiveTheme(tokens) }
}
```

局部 Naive UI 组件还要嵌套 `NConfigProvider`，将 `dark` 映射为 `darkTheme` 或 `null`，把 `overrides` 传给 `theme-overrides`。设置弹层的传送目标为预览容器，防止脱离局部变量作用范围。

### 增加字段或升级组件库

1. 新增项目字段时同步维护 `src/core/theme/types.ts`、`define.ts`、令牌计算和适配器。需要在线编辑时补充 `edits.ts` 的校验与 `variables.ts` 的字段说明。新增个人偏好还需检查 `preferences.ts`、Store、`useTheme` 和存储迁移。
2. 升级 Naive UI 时检查 `src/core/styles/button.css` 的实心按钮识别、`select.css` 的高亮过渡和 `useTableTheme` 的行背景变量。普通页面、弹窗和浮层都要检查。新增预览同步更新 `src/views/theme/gallery/catalog.ts` 和分类示例。
3. 执行 `npm run check`、`npm run build` 和 `npm run docs:build`。重点核对 `tests/themeEditor.ts` 的组件与变量覆盖、`tests/firstPaint.ts` 的首屏，以及 `tests/storage.ts` 的旧偏好迁移。
