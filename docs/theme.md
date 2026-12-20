# 主题开发与扩展

日常调整请先看[主题配置速查](theme-guide.md)。以下内容供接入新页面、增加配置字段或升级 Naive UI 时查阅。

## 配置与运行流程

1. [默认配置](../src/config/theme.ts)用 `defineThemeConfig` 定义初始偏好、高度和持久化策略。[公共样式](../src/config/themes/common.ts)用 `defineCommonTheme` 定义所有皮肤的样式。[皮肤注册表](../src/config/themes/index.ts)只注册通过 `defineTheme` 定义的可选皮肤。配置文件直接从 `../../core/theme/define`（皮肤目录内）导入校验函数，避免循环依赖。开发启动和构建时都会检查配置，错误信息包含字段位置。
2. [首屏脚本](../src/core/theme/first.ts)读取允许恢复的偏好，结合系统模式和皮肤生成背景、`.dark` 及 `color-scheme`。[构建插件](../build/firstPaint.ts)通过 esbuild 将它放入 head。若站点启用严格 CSP，部署时为这段内联脚本配置对应哈希。
3. [Pinia](../src/core/stores/theme.ts)只写用户主动设置的字段。完整偏好由 `normalize` 补齐，`resolveTheme` 决定明暗和主色，生成只读令牌。首屏与运行时共用 [schemeFor](../src/core/theme/tokens/scheme.ts)，新增背景配置时检查首帧一致性。
4. [bootstrap](../src/core/bootstrap.ts)在挂载前把完整 CSS 变量写入根节点。[AppProvider](../src/core/providers/AppProvider.vue)根据同一组令牌生成 Naive UI 覆盖值。卸载时停止监听并释放 Pinia。业务页面只调用 `useTheme()`，不要直接写存储或根样式。Provider 后代可用 `useThemeVars()` 查看最终组件变量。

## 实验室目录和维护方式

- [共享编辑器](../src/components/theme/)由 ThemePanel 按需加载。[variables.ts](../src/components/theme/variables.ts)参考 [Naive UI 官方编辑器](https://github.com/tusen-ai/naive-ui/blob/main/src/theme-editor/src/ThemeEditor.tsx) 的读取方式，在当前模式合并 common 后调用组件的 self，再叠加项目适配和编辑值。内部选择框等子主题通过 peers 路径访问。变量说明由 [labels.ts](../src/components/theme/labels.ts) 的术语表和专用说明组合生成。
- [edits.ts](../src/core/theme/edits.ts)读取打包变量与浏览器差异。项目颜色在首屏和运行时共用。组件样式在皮肤之后逐字段合并，原有 `setComponents` 显式偏好继续优先。原生变量最后写入 Naive UI 的主题覆盖对象，原生实心背景优先于同一状态的自动渐变。新增项目字段时同步检查字段列表、校验和对应令牌。
- [实验室页面](../src/views/theme/)保留 `/theme` 路由。[ProjectPreview.vue](../src/views/theme/ProjectPreview.vue) 集中演示项目交互，[gallery](../src/views/theme/gallery/) 按类别异步加载组件示例。修改示例时同步更新 [catalog.ts](../src/views/theme/gallery/catalog.ts)，避免搜索与实际展示脱节。全局样式由 AppProvider 单次挂载。
- 升级 Naive UI 后运行 [覆盖测试](../tests/themeEditor.ts) 所在的 `npm test`。检查新组件、变量中文说明、内部子主题与样式选择器。编辑器按浅深模式读取实际变量，数量可能不同。生产部署需同步打包公式预览所用的 KaTeX 字体。

## 新页面的组件接入

常规按钮、输入框、下拉框、弹窗与表头自动继承 Provider 设置。表格选中行和横向菜单的接入方式可参考[完整表格示例](../src/views/theme/components/PreviewTable.vue)和下方说明。

- **按钮渐变**。实心 `NButton` 按 `type` 读取 `components.button` 下的同名配置，未指定类型时使用 `default`。`type="tertiary"` 可独立配置，布尔属性 `tertiary` 仍是弱化样式。禁用、文字、幽灵、弱化、显式指定 `color` 的按钮保持组件原有样式。Naive UI 2.42.0 的部分变体共用相同类名，[按钮样式](../src/core/styles/button.css)通过实心按钮独有的聚焦色变量区分。升级组件库或开启 `inline-theme-disabled` 前需要复测该选择器。

- **下拉渐变**。所有 `NSelect`（含弹窗和浮层）自动生效，无需传菜单类名。通过组件自带的 `.n-select-menu` 限定范围。在主题的 `components.select` 中设置高亮背景 `pendingBackground` 和选中背景 `selectedBackground`，均支持纯色和线性渐变。Naive UI 2.42.0 负责提供纯色，[下拉样式](../src/core/styles/select.css)在选项的 `::before` 上保留背景图，通过透明度控制鼠标和键盘高亮。移出时直接移除渐变会短暂露出底色，引起闪烁。升级组件库时请检查快速划过、禁用项和选中项的显示。
- **选中行背景**。在脚本中写 `const rowProps = useTableTheme(checked)`，将 `checked` 绑定到 `v-model:checked-row-keys` 并传入 `:row-props="rowProps"`。从 [@/core](../src/core/index.ts) 导入函数。默认匹配 `row.key`，其他键可用 `rowProps({ key: row.id })` 转换。选中优先于悬浮和隔行。当前版本未暴露选中行颜色，内部变量集中在该函数。
- **横向菜单背景**。纵向菜单使用组件覆盖值。横向菜单通过 `node-props` 将 `bg-[var(--menu-active)]` 绑定到当前项，参考[实验室的 NMenu](../src/views/theme/ProjectPreview.vue)。
- **升级验证**。在普通页、Modal 和 Popover 中分别检查表头、斑马纹、勾选与取消。展开 Select，验证鼠标按下、键盘高亮、滚动和禁用项。保留输入和选中状态切换主题，确认渐变与纯色之间无残留。

## 偏好与迁移

业务页使用 `useTheme()` 获取只读 `preferences`、`tokens`、`dark`。设置动作有 `setMode`、`setPreset`、`setPrimaryColor`、`setRadius`、`setFontSize`、`setDensity`。切换预设只清除自定义主色，保留其他偏好。主色传 `null` 重新跟随预设。

以下调用演示设置页的独立操作，实际项目应绑定到相应用户事件。项目代码中长期固定的样式请写入配置文件。

```ts
import { useTheme } from '@/core'

const { setComponents, resetComponent, resetTheme } = useTheme()

setComponents({ buttonRadius: 12 })
setComponents({ tableHeader: '#DCEAFE' }) // 保留上次的按钮圆角
resetComponent('tableHeader') // 仅撤销表头，回到皮肤或项目配置
setComponents({}) // 撤销所有用户组件覆盖，保留其他偏好
resetTheme() // 恢复项目默认值，并在允许写入时删除本应用的主题键
```

- 存储键沿用 `jsj:theme`。新用户只调圆角后保存 `{"version":1,"radius":8}`。未选字段跟随今后的项目配置，主动选择与当前默认值相同也会被记住。
- 原完整 v1 记录无法区分用户选择和历史默认值，升级时保留全部有效字段。若希望重新跟随项目默认值，使用“恢复默认”。切勿清空整个站点存储。
- v0 的 `dark` 和 `color` 分别迁移为 `mode` 和 `primaryColor`，下次修改时保存为 v1。未知版本在写入或重置前都会复核，拒绝覆盖。坏 JSON 回退到默认，存储异常时仍可在内存中换肤。
- 当 `persist: false` 时，首屏和运行时都跳过 localStorage。添加新的用户偏好时同步修改类型、[偏好白名单](../src/core/theme/preferences.ts)、Store、组合式函数和[存储测试](../tests/storage.ts)。仅增加皮肤样式不需要变更存储版本。

在内存中验证旧版迁移可使用下面的代码，第二个参数显式启用传入的测试存储。

```ts
import { restore } from '@/core/theme/storage'

const restored = restore(
  {
    getItem: () => JSON.stringify({ version: 0, dark: true, color: '#123456' }),
    setItem: () => undefined,
  },
  true,
)
console.assert(restored.mode === 'dark' && restored.primaryColor === '#123456')
```

## 令牌与适配

| 输入                               | 处理规则                                                                                                               |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 自定义主色或皮肤主色               | 500 是原色。50–400 依次混白 92%、83%、68%、49%、26%，600–950 依次混黑 10%、23%、36%、49%、62%                          |
| 悬浮、按下                         | 向原主色的可读前景混色。浅色混入 14% 和 27%，深色混入 21% 和 36%。每个状态重新选择黑白文字                             |
| accent、selected、primary-disabled | accent 以 5% 步长向容器前景调整到 4.5:1。未指定选中色时，容器混入浅色 13% 或深色 24% 的 accent。禁用主色混入 35%       |
| 纯色、透明色、渐变                 | 纯色填六位 HEX。CSS 色值保存空格分隔的 RGB 通道，支持 Tailwind 的 /20。透明焦点环单独生成 RGBA。渐变只进入独立背景变量 |
| 组件差异                           | common.ts 共用 → common.ts 当前模式 → 皮肤共用 → 皮肤当前模式 → 用户组件偏好。逐字段合并，按钮按类型、状态分别合并     |

增加组件配置时，在 [types.ts](../src/core/theme/types.ts) 添加带中文注释的可选字段，按需更新 [define.ts](../src/core/theme/define.ts) 校验，在[组件计算](../src/core/theme/tokens/components.ts)中提供回退值，最后对接[对应适配器](../src/core/theme/adapters/naive/)并补测试。配置的 `text`、`border` 在令牌中分别对应 `foreground`、`default`，已有工具类无须改名。

## 局部区域与新适配器

每个区域传入不同根元素和自己的配置，嵌套 NConfigProvider，并将传送目标指向对应区域。局部预览不写全局偏好。皮肤编辑器可以将新草稿通过 `defineTheme` 校验后临时加入注册表。下面的图表颜色示例只消费令牌，不依赖 ECharts。

```ts
import { defaults } from '@/config/theme'
import { defineTheme, presets, resolveTheme } from '@/core/theme'
import { chartColors } from '@/core/theme/adapters/chart'
import { toCssVariables } from '@/core/theme/adapters/css'
import { createNaiveTheme } from '@/core/theme/adapters/naive'
import { applyTheme } from '@/core/theme/apply'

export function preview(root: HTMLElement) {
  const draft = defineTheme({ name: '预览', primary: '#0891B2' })
  const { tokens, dark } = resolveTheme({ ...defaults, preset: 'draft', mode: 'dark' }, false, {
    ...presets,
    draft,
  })
  applyTheme(root, toCssVariables(tokens))
  return { dark, overrides: createNaiveTheme(tokens), series: chartColors(tokens) }
}
```
