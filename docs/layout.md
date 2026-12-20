# 可选布局与布局实验室

普通页面继续在 `src/router/index.ts` 直接注册。应用入口、Provider 和全局 Store 无须引入布局。默认后台布局使用 JSJ 主题变量，布局状态跟随组件实例销毁。

## 用子路由接入

在现有路由数组追加一个父路由。示例复用主题实验室，业务中换成自己的页面。主题实验室有 `min-h-screen`，嵌入时可把页面根高度改为容器的 100%，避免额外滚动。

```ts
{
  path: '/admin',
  redirect: '/admin/home',
  component: () => import('@/layouts/BasicLayout.vue'),
  children: [
    {
      path: 'home',
      component: () => import('@/views/theme/index.vue'),
      meta: { title: '工作台', icon: '⌂', affix: true },
    },
  ],
}
```

- 使用父路由的静态 children 生成菜单，目录可省略 component。使用绝对路径作为菜单 key。分组路径与叶子路径应唯一。
- `meta.hideInMenu` 隐藏整棵分支，带参数的详情路由不直接生成菜单。可用 `meta.activeMenu` 指定高亮路径。
- 在开发页 `/icons` 搜索并复制图标名。路由的 `meta.icon` 和后台菜单的 `icon` 都可直接填 `ion:desktop-outline` 或 `custom:pump`。菜单、面包屑和标签页共用显示组件，仍可用 `#icon="{ item }"` 自定义。仅后台提供的名称需要配置构建清单或单独部署图库，详见[离线图标说明](../tools/icons/README.md)。
- 动态权限或自定义数据可给 BasicLayout 传入 menus，数据源自行过滤权限。纯展示组件 Layout 只接收 menus、activeKey 和 config，监听 select 后由调用者处理跳转。
- 右键标签可固定、刷新、关闭或关闭其他页，中键关闭非固定标签。标签以 fullPath 区分。开启 `content.keepAlive` 后缓存最近访问的标签，`content.maxCache` 默认 10，关闭标签或刷新将释放对应缓存。开启偏好设置或 track-hidden-tabs 时，隐藏标签栏仍保留缓存。刷新浏览器不会保存标签。
- 可用 header、sidebar、toolbar、breadcrumb、footer 插槽。Layout 的默认插槽是业务内容，BasicLayout 自动放入 RouterView。

## 产品中的偏好设置

普通路由直接使用 BasicLayout 即可。也可通过父路由的 `props` 传入相同参数。下例开放两种布局、侧栏宽度、系统名称和全局主题。

```vue
<script setup lang="ts">
import { BasicLayout, type PreferenceOptions } from '@/layouts'

const preferences = {
  allow: ['mode', 'sidebar.width', 'brand.title', 'theme'],
  modes: ['sidebar', 'mixed'],
  storageKey: 'admin:layout:v1',
} satisfies PreferenceOptions
</script>

<template>
  <BasicLayout :preferences="preferences" />
</template>
```

| 用法                                                              | 效果                                             |
| ----------------------------------------------------------------- | ------------------------------------------------ |
| `<BasicLayout />` 或 `:preferences="false"`                       | 无设置图标、快捷键和偏好读写                     |
| `<BasicLayout preferences />`                                     | 开放全部设置，默认仅在组件实例内生效             |
| `:preferences="{ allow: 'all', storageKey: 'my-layout:v1' }"`     | 完整设置并在当前浏览器标签页保存，支持分辨率预览 |
| `:preferences="{ allow: ['tabbar.enabled', 'content.padding'] }"` | 仅切换标签栏和调整内容边距。空数组关闭入口       |

- `allow` 支持字段和分组，如 `header.enabled`、`sidebar.width`、`navigation`、`menu`、`brand`、`content`。开放 `mode` 才能切换布局，`modes` 限制可选模式。每种模式单独保存调整。
- `background` 单独控制工业背景图层。开放 `brand` 或 `menu` 不会自动开放背景图片。菜单状态的文字与透明度还需开放 `menu`。只有完整开放时提供配置导入、导出和页面选取。
- `theme` 开放调色板图标和全局主题弹窗。主题偏好与布局配置独立保存，重置布局不影响主题。
- 为不同项目和用户指定不同的 storageKey。上述配置只控制客户端界面，业务权限与数据访问仍由应用管理。

## 单独使用导航

```vue
<script setup lang="ts">
import { ref } from 'vue'
import LayoutNavigation from '@/layouts/LayoutNavigation.vue'

const active = ref('home')
const menus = [
  { key: 'home', title: '首页' },
  { key: 'device', title: '设备' },
  { key: 'log', title: '日志' },
  { key: 'settings', title: '设置' },
]
</script>

<template>
  <div style="height: 80px">
    <LayoutNavigation
      :menus="menus"
      :active-key="active"
      :brand="{ title: '调度中心', position: 'center' }"
      :navigation="{ split: 'auto', gap: 12 }"
      @select="active = $event"
    />
  </div>
</template>
```

居中按导航容器宽度计算，左右等宽，菜单过多可以横向滚动。外部工具栏会占用导航可用空间。默认左侧多一项，`extraSide: 'right'` 可改方向。可用 `split: { after: 'device' }` 或 `split: { left: ['home'], right: ['log'] }`，手动分组按指定顺序去重，剩余菜单追加到右侧。标题按自然顺序插入时用 `brand.position: 2`，表示第二项后面。

完整自定义顺序时使用 navigation.items，优先于自动分组。可放置 menu、brand、text、slot、image、spacer、divider。仅渲染明确列出的元素。

```ts
const navigation = {
  items: [
    { type: 'menu', key: 'home' },
    { type: 'text', text: '生产区' },
    { type: 'brand' },
    { type: 'menu', key: 'log' },
    { type: 'slot', name: 'clock' },
  ],
}
```

## 模式与装饰层

`config.mode` 统一控制页面结构。侧边导航 `sidebar` 为默认值，另外有顶部导航 `horizontal`、混合导航 `mixed`、工业布局 `industrial` 和全屏内容 `screen`。混合导航把标题固定在左栏上方。全屏模式隐藏导航、标签栏和页脚。

只有工业布局支持背景图片。旧版使用 `mode: 'horizontal'` 和背景图的配置请改为 `industrial`。保留原有的 `@/layout-presets/*` 导入路径。

```ts
import type { LayoutConfig } from '@/layouts'

export const config = {
  mode: 'industrial',
  brand: {
    title: '综合监控系统',
    width: 420,
    background: [{ image: '/title.webp', size: 'contain', offsetY: 6, width: '110%' }],
    text: { fontSize: 26, offsetY: -2 },
  },
  navigation: {
    left: { align: 'outer', offsetX: 8 },
    right: { align: 'even', offsetY: 2 },
    mirrorBackground: true,
  },
  menu: {
    item: {
      shape: 'trapezoid',
      background: { image: '/normal.webp' },
      active: { background: { image: '/active.webp' } },
    },
  },
} satisfies LayoutConfig
```

示例图片路径需要换成实际地址。配置按对象递归合并，数组整组替换。每个 background 可以是对象或从底到顶的图层数组。尺寸和偏移可用数字像素或 CSS 长度。镜像只改变右侧装饰和斜边方向。定位支持 inner、outer、even 和 center。形状支持 rectangle、rounded、parallelogram、trapezoid，或 custom 配合 clipPath。详细类型见 [types.ts](../src/layouts/types.ts)。

## 布局实验室

运行 `npm run dev` 后从首页进入 `/layout`，或运行 `npm run layout:studio` 直接打开。旧地址 `/layout-demo` 和 `/layout-studio` 会重定向到新路由。实验室及旧地址只在开发环境注册。

1. 默认直接显示运行概览。点击右上角齿轮或按 `Alt + ,` 打开偏好设置。顶部导航、混合导航和隐藏顶栏时，齿轮悬浮在右侧。
2. 拖动抽屉左边缘调整宽度。抽屉没有遮罩，修改会直接作用于当前页面。点击“从页面选取配置区域”后选取标题、菜单、侧边栏等区域，按 Esc 取消。
3. “布局”选择模式，“导航”调整菜单和字体，“标题”编辑标识。悬停或聚焦问号查看说明。调色板图标打开主题窗，拖动标题栏可移动窗口。点窗口右上角的关闭按钮退出。
4. 工业模式下打开“背景”，选择菜单项，点击属性旁的链条，将该属性同步到普通、悬浮、选中和禁用状态的同一图层。左右菜单组也能双向同步。再次点击解除，不会撤销已同步的值。链接只用于当前编辑，导出的是各状态实际值。
5. “高级”提供代码、JSON 保存、清除配置和分辨率预览。只导入可信配置。上传图片以内嵌 Data URL 保存，大图片建议改用静态资源地址。存储受限时请先导出配置。

### 调整工业菜单

- 斜边拼接可以从 `navigation.gap: -14` 和 `menu.item.width: 136` 开始。负值只让同组菜单重叠。使用图片的状态保留透明轮廓，纯色状态沿用配置形状。移除所有状态的菜单图片后可重新编辑形状。
- 在“导航”中展开内边距、导航字体或菜单组定位。用 `menu.item.align` 控制图标、文字和箭头整体的位置，`contentGap` 控制三者之间的间隔。四边内边距按像素设置。字号、字重、字间距、斜体和图标大小均可单独修改，字体名称需在用户设备上可用。
- 两组都可见且都有编辑权限时，定位属性默认联动。水平偏移镜像，垂直偏移与排列同向。点链条解除某项联动，重新开启时以当前侧为准。
- “背景”仅列出当前可见的区域。隐藏顶栏时，菜单、标题和菜单组背景不再列出，重新开启后保留之前的值。

[实验室](../src/views/layout-demo/DemoLayout.vue) 只使用一个 BasicLayout。偏好抽屉、工业背景面板、主题弹窗按需加载。布局组件运行时无需引入 tools 下的文件。

运行 `npm run layout:check` 执行布局测试。精简模板时可以移除开发路由、首页开发入口和 src/views/layout-demo。若完全不用布局，还可以一并删除 src/layouts、src/layout-presets、tools/layout-studio 和 package.json 的两条 layout 命令。
