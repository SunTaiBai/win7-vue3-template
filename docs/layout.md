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
      component: () => import('@/views/home/index.vue'),
      meta: { title: '工作台', icon: '⌂', affix: true },
    },
  ],
}
```

- 使用父路由的静态 children 生成菜单，目录可省略 component。使用绝对路径作为菜单 key。分组路径与叶子路径应唯一。
- `meta.hideInMenu` 隐藏整棵分支，带参数的详情路由不直接生成菜单。可用 `meta.activeMenu` 指定高亮路径。图标默认展示文本，可通过 `#icon="{ item }"` 接入图标组件。
- 动态权限或自定义数据可给 BasicLayout 传入 menus，数据源自行过滤权限。纯展示组件 Layout 只接收 menus、activeKey 和 config，监听 select 后由调用者处理跳转。
- 右键标签可固定、刷新、关闭或关闭其他页，中键关闭非固定标签。标签以 fullPath 区分。开启 `content.keepAlive` 后缓存最近访问的标签，`content.maxCache` 默认 10，关闭标签或刷新将释放对应缓存。关闭标签栏时不使用标签缓存。刷新浏览器不会保存标签。
- 可用 header、sidebar、toolbar、breadcrumb、footer 插槽。Layout 的默认插槽是业务内容，BasicLayout 自动放入 RouterView。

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

## 预设与装饰层

默认后台无需导入预设。按需从 `@/layout-presets/horizontal`、`mixed`、`industrial` 或 `screen` 导入同名配置。全屏预设隐藏导航，页面自行提供跳转入口。把最终配置通过父路由的 `props: { config }` 传入，或在自己的布局页面使用 `<BasicLayout :config="config" />`。需要懒加载资源时在该布局页中导入预设。

```ts
import { industrial } from '@/layout-presets/industrial'
import { mergeLayoutConfig } from '@/layouts/config'

export const config = mergeLayoutConfig(industrial, {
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
})
```

示例图片路径需要换成实际地址。配置按对象递归合并，数组整组替换。每个 background 可以是对象或从底到顶的图层数组。尺寸和偏移可用数字像素或 CSS 长度。镜像只改变右侧装饰和斜边方向。定位支持 inner、outer、even 和 center。形状支持 rectangle、rounded、parallelogram、trapezoid，或 custom 配合 clipPath。详细类型见 [types.ts](../src/layouts/types.ts)。

## 布局实验室

运行 `npm run dev` 后从首页进入 `/layout`，或运行 `npm run layout:studio` 直接打开。旧地址 `/layout-demo` 和 `/layout-studio` 会重定向到新路由。实验室及旧地址只在开发环境注册。

1. 默认直接显示运行概览。点击右上角齿轮或按 `Alt + ,` 打开偏好设置。顶部导航、混合导航和隐藏顶栏时，齿轮悬浮在右侧。
2. 拖动抽屉左边缘调整宽度。抽屉没有遮罩，修改会直接作用于当前页面。点击“从页面选取配置区域”后选取标题、菜单、侧边栏等区域，按 Esc 取消。
3. “布局”调整模式、预设和尺寸，“导航”调整菜单形状和排列，“标题”和“背景”编辑标识和图层。“高级”提供代码预览、JSON 保存、清除配置和按需打开的分辨率预览。
4. 同一浏览器标签页内自动保存配置。切换预设会加载对应默认配置，可以撤销。关闭浏览器标签页前请导出 TypeScript 或保存 JSON。浏览器禁用存储或图片过大时仅保留内存中的修改。只导入可信的本工具配置。

业务项目只需要将导出的配置传给 BasicLayout。实验室通过 toolbar 插槽接入齿轮，首次打开时才加载工具目录内的抽屉。实验室启用 `track-hidden-tabs`，临时隐藏标签栏时继续保留标签和缓存。普通 BasicLayout 默认关闭此选项。

本地上传的图片以内嵌 Data URL 保存，导出可直接使用。较大的图片建议改成业务资源导入。手填 URL 会保留原值，需确保实际项目可访问。未提供自由拖拽设计画布。

`npm run layout:check` 单独检查工具与布局类型并执行布局测试。业务仍使用原有构建命令。Tailwind 排除 layouts 和 layout-presets，组件使用局部 CSS，项目扩展的工具类放在业务页面。

如需精简模板，可删除 tools/layout-studio 和 package.json 的两条 layout 命令。实验室会自动隐藏齿轮，继续使用默认布局。若要移除整个实验室，再删除 src/router/index.ts 和 src/views/PortalPage.vue 中相应的开发环境代码块及 src/views/layout-demo。业务未引入时可同时移除 src/layout-presets 和 src/layouts。
