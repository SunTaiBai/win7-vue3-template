# 工业导航与背景

<script setup>
import LayoutPreview from '../.vitepress/components/LayoutPreview.vue'
</script>

<LayoutPreview :initial="{mode:'industrial'}" />

在 [src/config/layout.ts](../../src/config/layout.ts) 中保留权限导出并使用 `defineLayout({ mode: 'industrial', preferences })` 即可试用。要调整菜单间距可设置 `modes.industrial.navigation.gap`。

单独使用组件时，把 `config.mode` 设置为 `'industrial'`，可直接启用居中标题、左右菜单、内置导航切片和独立的深色主题。切换到其他模式后恢复原主题。要修改默认配色，请看[主题联动](./preferences.md#主题联动)。

![实际工业导航，设备管理为选中态，左右功能不同](/layout-demo/industrial.png)

在宽度不超过 680 px 的窗口中，居中标题单独占一行，左右菜单组排在第二行。每组都能独立横滑或使用鼠标滚轮浏览，切换页面后会自动显示当前入口。高度不足时顶栏会为两行内容预留空间。使用 `navigation.items` 自定义顺序时保留原编排。

```ts
import type { LayoutConfig } from '@/layouts'

const config = {
  mode: 'industrial',
  brand: { title: '园区运维中心' },
  navigation: { split: 'auto' },
} satisfies LayoutConfig
```

## 选择菜单排列方式

下表使用[完整接入示例](./quick-start.md#完整接入示例)中的四个一级菜单键。左右菜单展示不同功能，无须复制菜单数据。常见情况直接用 `brand.position: 'center'` 和 `navigation.split: 'auto'`。

| 配置                                              | 效果                                                          |
| ------------------------------------------------- | ------------------------------------------------------------- |
| `navigation.split: 'auto'`                        | 按顺序平分，奇数时左侧多一个，`extraSide: 'right'` 可改到右侧 |
| `navigation.split: 2`                             | 前两项放在左组                                                |
| `navigation.split: { after: '/ops/devices' }`     | 在指定键之后分组，找不到时回到自动平分                        |
| `brand.position: 2`                               | 标题按自然顺序插到第二项后，0 表示最前。与视觉居中不同        |
| `navigation.split: { left: [...], right: [...] }` | 按指定键和顺序分配，左组先取，去重，余项追加在右侧            |
| `navigation.items`                                | 完全按给定元素序列渲染，未列出的菜单不会自动补上              |

左右分组时，`center` 以导航容器的可用宽度为准，左右等宽且可横向滚动。外部工具栏会占用宽度。显式 `items` 优先于分组，手动左右数组优先于数字标题位置。标题还可取 `start`、`end` 或 `false`。建议一次只采用一种分组规则。

下面示例将告警调到左侧。将 `navigation` 作为工业布局的同名字段传入，保留 `brand.position: 'center'`。

```ts
import type { Navigation } from '@/layouts'

export const navigation = {
  split: {
    left: ['/ops/overview', '/ops/alerts'],
    right: ['/ops/devices', '/ops/reports'],
  },
  align: 'inner',
  gap: -12,
  mirrorBackground: true,
  left: { offsetX: -4, offsetY: 2 },
  right: { offsetX: 4, offsetY: 2 },
} satisfies Navigation
```

`inner` 靠近标题、`outer` 靠向两端、`even` 均匀分布、`center` 组内居中。单组 `align` 优先于公共值。需要在菜单之间穿插文字、图片或插槽时，改用下列配置，并给 `BasicLayout` 增加 `<template #shift>白班</template>`。

```ts
import type { Navigation } from '@/layouts'

export const customNavigation = {
  items: [
    { type: 'menu', key: '/ops/overview' },
    { type: 'text', text: '生产区' },
    { type: 'menu', key: '/ops/devices' },
    { type: 'brand' },
    { type: 'menu', key: '/ops/alerts' },
    { type: 'menu', key: '/ops/reports' },
    { type: 'spacer' },
    { type: 'divider' },
    { type: 'slot', name: 'shift' },
  ],
} satisfies Navigation
```

自定义序列也支持 `{ type: 'image', src: '/layers.svg', alt: '标识' }`。其中 `menu` 只查找当前传入的顶层菜单。使用序列后左右组定位和组镜像不参与排列。

## 背景图层与菜单状态

工业模式使用独立的“背景”面板。普通布局的图片、渐变和遮罩在[外观](./appearance.md#菜单继承和背景编辑)编辑。内置切片由 [本地素材映射](../../src/layouts/art/index.ts) 解析，配置里保留稳定名称，构建后由 Vite 解析实际资源地址。

```ts
import type { LayoutConfig } from '@/layouts'

export const industrialConfig = {
  mode: 'industrial',
  header: {
    height: 84,
    background: [{ image: 'industrial/nav-steel.png', size: '100% 100%' }],
  },
  brand: {
    title: '园区运维中心',
    position: 'center',
    width: 424,
    height: 66,
    text: { fontSize: 24, letterSpacing: 3, offsetY: -1 },
    background: [{ image: 'industrial/title.png', position: 'center' }],
  },
  navigation: { split: 'auto', gap: -12, mirrorBackground: true },
  menu: {
    item: {
      width: 156,
      height: 44,
      align: 'center',
      contentGap: 6,
      background: [{ image: 'industrial/menu.png' }],
      active: {
        background: [{ image: 'industrial/active.png', height: '108%', offsetY: 1 }],
      },
    },
  },
} satisfies LayoutConfig
```

- **图层顺序**　`background` 接受单个对象或从底到顶的数组。用 `[]` 显式清空预设。图层的 `width`、`height`、`offsetX`、`offsetY` 支持数字像素和 CSS 长度，正值分别向右、向下。
- **图片适配**　`size` 默认 `'100% 100%'`，可改为 `'contain'` 或 `'cover'`。`position` 控制图层内图片对齐，`repeat` 控制平铺。`opacity` 为 0 到 1，`scale` 为倍数，`rotate` 为角度，`flipX` 和 `flipY` 控制翻转。右组镜像与水平翻转同时启用时相互抵消。
- **状态覆盖**　先合并 `menu.item`、`menu.levels[层级]` 和 `menu.overrides[菜单键]`，再按禁用、选中、悬停或聚焦、普通的优先顺序取外观。状态未提供背景时沿用普通背景。图片层保留透明轮廓，独立的纯色层仍会绘制。
- **自定义图片**　可直接导入本地文件并赋给 `image`，例如 `import banner from '@/layouts/art/nav-steel.png'` 后设置 `background: [{ image: banner }]`。上传图片会保存为 Data URL，大图建议作为项目静态资源管理。

<figure class="layout-shot"><img src="/layout-demo/industryPanel.png" loading="lazy" width="384" height="680" alt="工业模式在背景选项卡按目标区域和图层设置图片" /><figcaption>选择“顶部导航”替换整条底图，选择“菜单项”分别编辑状态。</figcaption></figure>

## 调整工业菜单

- 斜边拼接可以从 `navigation.gap: -14` 和 `menu.item.width: 136` 开始。负值只让同组菜单重叠。使用图片的状态保留透明轮廓，纯色状态沿用配置形状。移除所有状态的菜单图片后可重新编辑形状。
- 在“导航”中展开内边距、导航字体或菜单组定位。用 `menu.item.align` 控制图标、文字和箭头整体的位置，`contentGap` 控制三者之间的间隔。四边内边距按像素设置。字号、字重、字间距、斜体和图标大小均可单独修改，字体名称需在用户设备上可用。
- 两组都可见且都有编辑权限时，定位属性默认联动。水平偏移镜像，垂直偏移与排列同向。点链条解除某项联动，重新开启时以当前侧为准。
- “背景”仅列出当前可见的区域。隐藏顶栏时，菜单、标题和菜单组背景不再列出，重新开启后保留之前的值。

无图片时可选 `rectangle`、`rounded`、`parallelogram`、`trapezoid`，或选择 `custom` 并提供 `clipPath`。工业预设的普通和选中状态均自带图片，需要分别清空，例如 `menu: { item: { background: [], active: { background: [] }, shape: 'trapezoid' } }`。

工业模式下打开“背景”，选择菜单项，点击属性旁的链条，将该属性同步到普通、悬浮、选中和禁用状态的同一图层。左右菜单组也能双向同步。再次点击解除，不会撤销已同步的值。链接只用于当前编辑，导出的是各状态实际值。

::: tip 看不到背景设置
确认当前处于工业布局，顶栏已显示，且 `preferences` 允许 `background`。只开放 `header.background` 不会授予这组工具。见 [权限白名单](./preferences.md#偏好设置权限)。
:::
