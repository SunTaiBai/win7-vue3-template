# 普通布局外观

<script setup>
import LayoutPreview from '../.vitepress/components/LayoutPreview.vue'
</script>

<LayoutPreview :initial="{ mode: 'sidebar', modes: { sidebar: { sidebar: { detached: true }, appearance: { preset: 'rounded' } } } }" />

**快速试用**　打开 `/layout`，按 `Alt + ,`，在“布局”选择侧边、顶部、混合或全屏，再到“外观”选择风格。切换风格保留菜单结构、路由、主题和你逐项修改的值。工业布局继续使用自己的背景图层、菜单切片与主题，不读取普通外观。

## 先选编辑对象

在“外观”选择一个对象，下面只显示它的属性。对象列表跟随布局和开放权限变化。例如顶部导航没有侧边栏，全屏布局只保留整体布局、内容区和动画。完整权限下也可点“页面拾取”，再到预览中点选实际区域。

| 想调整的效果           | 编辑对象                       | 生效范围                                    |
| ---------------------- | ------------------------------ | ------------------------------------------- |
| 整个页面的底图         | 整体布局                       | 页面最底层。各区域的不透明底色会遮住底图    |
| 顶栏、侧栏或标题的背景 | 顶部栏、侧边栏、系统标题       | 仅对应容器，鼠标经过菜单时保持不变          |
| 鼠标移入时切换按钮底图 | 菜单项 → 菜单项交互状态 → 悬停 | 仅悬停的菜单按钮。选中或禁用时使用对应状态  |
| 下拉框底色与阴影       | 弹出容器                       | 整个弹出层。里面的按钮由“菜单项 → 弹出”控制 |
| 标签选中时的颜色       | 标签页 → 标签交互状态          | 标签的悬停和选中态只设置文字与背景颜色      |
| 过渡时长和动效         | 动画                           | 当前布局的页面与菜单过渡                    |

## 通栏顶栏与分离式侧栏

在“布局”选择侧边导航或混合导航。将“顶栏位置”设为“顶部通栏”，侧栏从顶栏下方开始，标题默认移到顶栏左侧。“标题 → 标题位置”可以把它放回侧栏顶部。打开“分离式侧栏”即可看到四周留白、圆角和阴影。两个开关可独立使用，现有页面默认维持原来的结构。

<div class="layout-steps">
  <figure><img src="/layout-demo/structure.png" alt="混合导航，顶栏位置已设为顶部通栏，分离式侧栏已打开" width="384" height="680" /><figcaption>① 布局 · 选通栏并分离侧栏</figcaption></figure>
  <figure><img src="/layout-demo/fill.png" alt="侧边栏渐变背景，115 度，从主色 28% 过渡到容器底色" width="384" height="680" /><figcaption>② 外观 · 选择侧边栏，在背景颜色右侧打开图层</figcaption></figure>
</div>

![品牌色通栏顶栏与独立侧栏的实际效果](/layout-demo/full.png)

- 在“外观 → 侧边栏”用“外间距”让整块侧栏和窗口边缘分开，用“内边距”控制菜单列表的留白。点击链条可在统一值和四个独立值之间切换。边距按上、右、下、左排列，圆角从左上角起顺时针排列。兼容旧配置时，单个数字的 `padding` 控制左右，上下沿用 7 px。要精确控制四边，请使用数组。
- `sidebar.detached` 提供默认的 12 px 外间距和圆角，并开启投影、关闭边框。单独调整的值始终优先，关闭分离后要清除这些值可用字段旁的还原按钮。
- `appearance.sidebar.linkWorkspace` 默认开启，标签栏和内容区域跟随侧栏上下留白，右侧与侧栏左侧留白对称。关闭后工作区用自己的间距。窄屏沿用抽屉，收起侧栏后可通过 `collapsedMode` 选择 `inherit` 继承、`plain` 主题底色，或用 `custom` 配合 `collapsedBackground` 单独指定底图。

::: details 完整配置示例 · 清透风格和自定义侧栏底图
用下例替换 [接入示例](./quick-start.md#完整接入示例)的 `OpsLayout.vue` 中的 `config`，保留原有类型导入和模板。要在开发时试用全部编辑功能，可暂时把 `:preferences` 的值设为 `true`。示例假设图片位于 `public/images/rail.webp` 且项目部署在站点根目录。实际接入时换成自己的图片地址，或用 Vite 导入图片后把导入值传给 `image`。只想试布局时可删除图片层。

```ts
import type { LayoutConfig } from '@/layouts'

const config = {
  mode: 'mixed',
  header: { placement: 'full' },
  sidebar: { detached: true },
  appearance: {
    preset: 'mist',
    header: { background: { gradient: { angle: 110, colors: ['surface', 'elevated'] } } },
    sidebar: {
      margin: [12, 12, 12, 12],
      padding: [8, 10, 8, 10],
      radius: 12,
      linkWorkspace: true,
      collapsedMode: 'plain',
      background: [
        { color: 'surface' },
        {
          image: '/images/rail.webp',
          size: 'cover',
          position: 'center',
          mask: 'surface',
          maskOpacity: 0.65,
        },
      ],
    },
    menu: { fontSize: 14, active: { iconColor: 'currentColor' } },
    topMenu: { active: { color: 'accent', indicator: 'bottom' } },
    sideMenu: { active: { background: 'primary/16', indicator: 'left' } },
    popupMenu: { height: 36, hover: { background: 'primary/10' } },
  },
  menu: {
    levels: { 2: { fontWeight: 600 } },
    overrides: { '/ops/devices/list': { active: { color: 'accent' } } },
  },
} satisfies LayoutConfig
```

:::

## 菜单继承和背景编辑

1. 在“外观 → 菜单项”先编辑“公共”，再选“顶部”“侧边”或“弹出”微调。每个分区都可以单独切换普通、悬停、选中、禁用四种状态。选中菜单的标识线、图标颜色和文字颜色可分别设定。手动覆盖的分区字段可单独还原。
2. 按原始菜单树层级或业务键定制时使用 `menu.levels` 和 `menu.overrides`，优先级依次为公共、分区、层级、单项。根菜单是第 1 层，混合导航的二级菜单即使移到侧栏也仍是第 2 层。单项键与菜单 `key` 一致。层级与单项使用 `ItemStyle`，普通文字色直接写 `color`，选中背景可以写 `active: { background: { color: 'primary/16' } }`。
3. 区域和各菜单状态的“背景颜色”右侧都有图层按钮。纯色可用主题色或自定义颜色，渐变可调整角度和多个均匀分布的色标，图片可设置适配、位置和遮罩。对透明菜单切片，未另行指定背景的交互状态会沿用普通图片。需要不同选中切片时单独设置选中状态。
4. 展开“高级选项 · 多图层”可叠加背景，数组从底到顶绘制。各图片层可独立调整位置、透明度、缩放和旋转。对照片加 `mask: 'surface'` 可随明暗主题切换遮罩颜色，`maskOpacity` 控制浓度，`fadeMask` 可向下渐隐。模糊只影响底图。
5. 选择本地文件后可以立即预览。含临时图片的整组背景不会写入会话存储，刷新或离开布局前请先导出。导出时图片内嵌为数据地址，大图建议换为项目资源路径。在“导出配置”中选择“项目入口”或“JSON 备份”，结构和外观会一起保存。

### 预览与联动

点击菜单状态按钮，可在页面上临时预览对应状态。优先显示刚拾取的菜单项，找不到可见目标时，在面板中显示同一个菜单组件的样例。点“结束预览”、切换对象或关闭面板即可恢复。预览不会跳转路由，也不会改变菜单的实际禁用权限。

同一菜单范围下，点击属性旁的链条会立即将当前值复制到四种状态。再次点击解除联动，已有值保留。联动期间还原属性也会同时还原对应状态，可用一次撤销恢复修改。标签页仅同步悬停和选中两种状态。只有各状态都允许修改这个属性时才显示链条。

只想替换悬停图片时，保持背景链条断开，选择“悬停 → 背景颜色 → 图层 → 图片”。只设置普通图片时，其余未指定背景的状态会沿用它。

## 给整个项目换一种风格

打开 [layout.ts](../../src/config/layout.ts)，修改 `modes[模式].appearance.preset`。项目默认使用经典。七种风格的具体差异见 [presets.ts](../../src/layouts/styles/presets.ts)。

| 风格 | 配置值    | 主要变化                                                 |
| ---- | --------- | -------------------------------------------------------- |
| 经典 | `default` | 保留现有导航和浏览器式弧边标签，菜单字号与圆角随主题变化 |
| 简约 | `simple`  | 透明选中背景、左侧标识线和下划线标签                     |
| 圆润 | `rounded` | 胶囊菜单、圆角卡片标签和较宽的间距                       |
| 紧凑 | `compact` | 减少留白、缩小菜单字体，隐藏标签图标                     |
| 卡片 | `card`    | 顶栏与侧栏使用阴影，内容区增加外边距和圆角               |
| 清透 | `mist`    | 顶栏和侧栏叠加主题渐变，顶部选中菜单带下划线             |
| 品牌 | `brand`   | 顶栏使用主题主色和配套文字色，侧栏用竖线标记选中项       |

以下代码可以直接放入 `src/config/layout.ts`。侧边和混合模式复用相同的菜单差异，顶部导航独立使用圆润预设。

```ts
import { defineLayout } from '@/layouts/project'
import type { LayoutStyle } from '@/layouts'

const shared = {
  preset: 'simple',
  menu: { fontSize: 14, gap: 4, active: { color: 'accent', background: 'primary/12' } },
  dark: { menu: { active: { background: 'primary/24' } } },
} satisfies LayoutStyle

export const preferences = false

export default defineLayout({
  preferences,
  mode: 'sidebar',
  modes: {
    sidebar: { appearance: shared },
    mixed: { appearance: { ...shared, tabs: { style: 'card', showClose: 'hover' } } },
    horizontal: { appearance: { preset: 'rounded', menu: { active: { indicator: 'bottom' } } } },
  },
})
```

只修改某个业务入口时，直接给 `BasicLayout` 或 `Layout` 的 `:config` 加 `appearance`。下面的例子还将用户权限限定为切换风格、修改菜单选中背景，以及单独调整深色选中背景。

```vue
<script setup lang="ts">
import { BasicLayout, type LayoutConfig, type PreferenceOptions } from '@/layouts'

const config: LayoutConfig = {
  mode: 'sidebar',
  appearance: {
    preset: 'card',
    tabs: { style: 'line', showIcon: false },
    transition: { page: 'fade', duration: 180 },
  },
}
const preferences: PreferenceOptions = {
  allow: [
    'appearance.preset',
    'appearance.menu.active.background',
    'appearance.dark.menu.active.background',
  ],
  storageKey: 'ops:appearance:v1',
}
</script>

<template>
  <BasicLayout
    :config="config"
    :preferences="preferences"
  />
</template>
```

## 按区域调整与主题联动

| 配置分组                           | 可调内容                                                                                                                                                      |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `menu`                             | 字体、间距、圆角和普通、悬停、选中、禁用四种状态。每种状态可改文字、图标、背景、边框、阴影与透明度，选中标识 `active.indicator` 取 `none`、`left` 或 `bottom` |
| `topMenu`、`sideMenu`、`popupMenu` | 顶部、侧边、弹出菜单的独立样式。还可覆盖菜单高度、图标大小、图标开关和内容间距                                                                                |
| `layout`、`brand`、`popup`         | 整体背景、标题背景、弹出菜单容器。`popup` 可单独设置圆角、边框和投影                                                                                          |
| `sidebar`、`header`、`footer`      | 背景、文字、分隔线和投影。侧栏另有内外边距、四角圆角、折叠背景、边框位置与投影强度                                                                            |
| `tabs`                             | 样式 `chrome`、`card` 或 `line`，间距、圆角、图标、悬停与选中色。非固定标签的 `showClose` 可选 `always`、`hover`、`never`                                     |
| `content`                          | 背景、圆角、投影和容器外边距 `inset`。容器内边距仍用布局配置的 `content.padding`                                                                              |
| `transition`                       | 基础时长 `duration` 使用毫秒，0 关闭过渡。页面切换可选 `fade-slide`、`fade`、`none`，菜单过渡可选 `expand`、`none`                                            |

颜色优先选主题色。`primary/12` 表示当前主题主色、不透明度 12%，换肤后继续跟随。文字可使用 `foreground`、`accent` 或主色底上的 `on-primary`。业务需要固定色时可用 `#1677FF`，已有业务变量时可用 `var(--brand)`。可用语义色见 [colorReference.ts](../../src/core/theme/colorReference.ts)。

样式按字段依次应用主题基础值、所选风格、分离式侧栏默认值和当前模式的 `appearance`。已授权的草稿先合入实例配置，同一路径以草稿为准。每一层先读取通用值，再读取该层的 `light` 或 `dark`。例如当前模式明确写了 `menu.gap`，切换风格时这个值会保留。省略字段即可继续继承。尺寸使用 px，完整字段和默认值见 [model.ts](../../src/layouts/styles/model.ts)。

## 可视化调试和导出

1. 选择“外观 → 通用”可同时配置浅色和深色，或选择“仅深色 / 仅浅色”。当前主题另有单独设置时，该设置优先。点击字段旁的还原按钮清除本次覆盖，重新继承项目值。顶部重置按钮会重置当前模式的整个布局草稿。
2. 完整权限下，点编辑对象旁的“页面拾取”或抽屉底部“从页面选取配置区域”，再点实际菜单、标签页、侧栏或内容区，可直接定位到对应对象和菜单范围。切换结构后，草稿按模式分别保留。
3. 点击“导出配置 → 项目入口”，核对生成的 `layout.ts`。全部已编辑模式、主题引用与原定交付权限会一起保留。
4. `allow: ['appearance']` 开放全部普通外观。仅授权 `appearance.menu` 时不包含 `appearance.dark.menu` 或 `appearance.light.menu`。按需额外开放这些路径。主题窗口由 `theme` 授权，导出工具需要完整权限。关闭偏好设置后，项目外观仍生效。

旧配置里的普通菜单字体、状态颜色、透明度、背景和 `navigation.gap` 在解析时迁移到 `appearance.menu`。普通区域原有的背景迁移到 `appearance` 下的对应区域，旧字段授权仍可用。新旧字段同时存在时以新字段为准。逐个菜单的 `menu.overrides` 继续生效。工业模式保留原字段与负间距。

## 局部 CSS 扩展

需要特殊阴影等细节时，可用业务外层类限定范围。公开的 `--jsj-*` 变量优先于面板值，适合产品固定样式。下面是普通 CSS 示例，若写在父组件的 `scoped` 样式中，可用 `:deep()` 匹配布局根节点。

```css
.ops .jsj-standard[data-layout-mode='mixed'] {
  --jsj-menu-active-background: rgb(var(--color-primary) / 18%);
  --jsj-tabs-radius: 8px;
  --jsj-content-shadow: 0 4px 18px rgb(0 0 0 / 8%);
}
```

只在使用布局的业务模块引入这类样式。无需在应用入口注册面板、引入布局样式或修改主题仓库。内部的 `--_jsj-*` 变量由解析器维护。

更多字段见 [外观 API](./config.md#layoutstyle)。
