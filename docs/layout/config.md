# 布局配置 API

`BasicLayout` 与 `Layout` 共用 `config: LayoutConfig`。可选字段省略时继承模式和项目设置。下表使用 TypeScript 的字段名，组件属性见 [组件 API](./api.md)。

## LayoutProject 项目配置

[设计器](./designer.md) 中的“字段 API”随模式筛选控件。按字段名或用途搜索，点“定位”可打开实际设置。下面的表格也覆盖代码专用字段。

| 字段          | 类型                      | 用途                                                                                                                |
| ------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `mode`        | `LayoutMode`              | 初始布局，省略时使用 `sidebar`                                                                                      |
| `common`      | 共享配置                  | 标题的 `title`、`logo` 和 `enabled` 放在 `common.brand`。缓存和边距放在 `common.content`。共享主题用 `common.theme` |
| `modes`       | 对应模式的 `ModeSettings` | 只读当前模式分支，优先于共享配置。模式内的 `theme` 允许主题覆盖对象或 `false`                                       |
| `preferences` | `Preferences`             | 默认关闭，可按路径和模式授权，见[偏好设置](./preferences.md)                                                        |

项目文件把 `preferences` 声明为同文件的命名导出，再传给 `defineLayout`，构建时可移除关闭的偏好模块。设计器生成的文件已包含这一声明。传给 `defineLayout` 时，可把下面的相对字段路径放进 `modes[模式]`。例如侧栏宽度写在 `modes.sidebar.sidebar.width`，权限路径为 `sidebar.width`。顶部导航不接受侧栏，工业模式沿用独有的背景和分组，普通布局使用 `appearance` 管理视觉样式。使用底层 `LayoutConfig` 时可直接传入下表字段。

## 布局预设

`config.mode` 选择结构，同时引入该结构的默认配置。一般只需要写差异，例如 `{ mode: 'industrial', brand: { title: '能源中心' } }`。可用模式以 [modes.ts](../../src/layouts/config/modes.ts) 为准，完整字段和单位见 [types.ts](../../src/layouts/types.ts)。

| 模式         | 导航和标题                         | 默认值及约束                                                                          |
| ------------ | ---------------------------------- | ------------------------------------------------------------------------------------- |
| `sidebar`    | 左侧菜单，标题默认在侧栏顶部       | 默认模式。展开宽 224 px，收起宽 60 px，顶栏高 50 px                                   |
| `horizontal` | 菜单全部置顶，标题在起始位置       | 默认菜单高 40 px，适合单层或下拉导航                                                  |
| `mixed`      | 顶栏显示一级菜单，侧栏显示当前分支 | 标题默认在侧栏顶部。顶部通栏时默认移到顶栏左侧，可用 `brand.position: false` 隐藏     |
| `industrial` | 中央标题，两侧独立菜单             | 顶栏高 84 px，标题 424 × 66 px，菜单 156 × 44 px，间距 −12 px，默认关闭标签栏和面包屑 |
| `screen`     | 全屏业务内容                       | 强制关闭顶栏、标签栏和页脚，不渲染侧栏。默认内容边距为 0                              |

侧边或混合布局在宽度不超过 760 px 时将侧栏改为抽屉。此时即便隐藏了顶栏，也会保留用于展开菜单的顶部区域。布局根容器默认高 `100vh`，内嵌业务页通常由内容区负责滚动，避免再给业务页设置一层 `100vh`。

### 复用配置

公共默认值见 [布局基础配置](../../src/layouts/config/index.ts)。解析时先应用公共值，再使用当前模式的预设，再合并调用方和已授权的用户配置，最后落实模式约束。对象按字段递归合并，数组整体替换。需要在业务配置间复用时使用 `mergeLayoutConfig`，避免浅拷贝覆盖同一对象下的其他字段。

```ts
import { mergeLayoutConfig } from '@/layouts'
import { industrial } from '@/layout-presets/industrial'

export const plantLayout = mergeLayoutConfig(industrial, {
  brand: { title: '能源调度中心', text: { fontSize: 22 } },
  navigation: { gap: -10, extraSide: 'right' },
  menu: {
    item: { width: 148, contentGap: 6 },
    overrides: { '/ops/alerts': { fontWeight: 700 } },
  },
  tabbar: { enabled: true },
  content: { keepAlive: true, maxCache: 12 },
})
```

把 `plantLayout` 传给 `:config` 即可。另有 `@/layout-presets/horizontal`、`@/layout-presets/mixed` 和 `@/layout-presets/screen` 的同名导出。侧边导航直接写 `mode: 'sidebar'`。如希望以后自动跟随内置预设，业务配置尽量只保留需要覆盖的字段。

**切换模式时的继承范围**　初始 `config` 属于它指定的模式。通过偏好抽屉切换到其他模式时，仅跨模式带入 `brand.title`、`brand.logo`、`brand.enabled`、`content.keepAlive` 和 `content.maxCache`，其余字段使用目标模式的预设和该模式已保存的草稿。例如示例切到工业模式时保留“园区运维中心”，内容边距采用工业预设的 16 px。用户在某个模式中改的标题也保存在该模式的草稿中。

## LayoutConfig

以下为侧边导航的基线。带 `enabled` 的区域可通过 `false` 隐藏。顶部、混合、工业和全屏模式会按上表覆盖。数字尺寸默认使用 px，`Length` 还接受 `'30%'` 等 CSS 长度。

| 字段路径                                  | 类型或范围                    | 默认与实际作用                                                                        |
| ----------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------- |
| `mode`                                    | `LayoutMode`                  | `'sidebar'`                                                                           |
| `header.enabled`、`header.height`         | 布尔、`Length`                | 显示，50。窄屏需要菜单时保留展开入口                                                  |
| `header.placement`                        | `'inset'`、`'full'`           | 默认贴在侧栏右侧，`full` 在侧边或混合导航下横跨窗口                                   |
| `sidebar.enabled`、`sidebar.collapsed`    | 布尔                          | 默认显示并展开，窄屏自动切换抽屉                                                      |
| `sidebar.width`、`sidebar.collapsedWidth` | 数字                          | 展开 224，折叠 60                                                                     |
| `sidebar.detached`                        | 布尔                          | 默认关闭。开启后提供 12 px 外间距和圆角、阴影及无边框的默认值                         |
| `breadcrumb.enabled`                      | 布尔                          | 侧边导航的默认顶栏显示面包屑                                                          |
| `tabbar.enabled`、`tabbar.height`         | 布尔、`Length`                | 默认显示，高 38。纯布局需提供 `#tabs`                                                 |
| `footer.enabled`                          | 布尔                          | `BasicLayout` 默认不生成页脚，启用后使用标题作兜底。纯布局提供 `#footer` 后可显式隐藏 |
| `content.padding`                         | 数字                          | 默认 20，工业 16，全屏 0                                                              |
| `content.keepAlive`、`content.maxCache`   | 布尔、数字                    | 默认关闭缓存，开启后默认保留 10 个最近访问的页面。仅路由布局管理实例                  |
| `brand`、`navigation`                     | `Brand`、`Navigation`         | 见[标题与分组](#标题与分组)                                                           |
| `menu`                                    | `item`、`levels`、`overrides` | 控制菜单样式。实际菜单数据由 `menus` 属性传入                                         |
| `appearance`                              | `LayoutStyle`                 | [普通模式的外观](#layoutstyle)。工业模式跳过                                          |
| `background`                              | `Background`                  | 工业布局整体底图。普通模式推荐 `appearance.layout.background`                         |

## 标题与分组

| 字段                                            | 值                                             | 说明                                                                                                                       |
| ----------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `brand.title`、`brand.logo`                     | 字符串                                         | 默认标题 JSJ，工业模式有自己的标题。图片可使用导入的本地资源                                                               |
| `brand.enabled`、`brand.position`               | 布尔、位置                                     | `enabled: false` 或 `position: false` 隐藏标题。顶部和工业支持 `start`、`center`、`end` 或菜单数量。通栏布局可设 `sidebar` |
| `brand.width`、`brand.height`                   | `Length`                                       | 默认根据可用空间和顶栏确定                                                                                                 |
| `brand.text`                                    | 对象                                           | `fontSize`、`fontWeight`、`letterSpacing`、`color`、`offsetX`、`offsetY`。文本偏移不移动底图                               |
| `navigation.split`                              | `'auto'`、数字、`{ after }`、`{ left, right }` | 按数量或唯一键拆分菜单，详见[编排规则](./industrial.md#选择菜单排列方式)                                                   |
| `navigation.extraSide`                          | `'left'`、`'right'`                            | 自动平分时多余的一项默认放在左侧                                                                                           |
| `navigation.items`                              | `ElementSpec[]`                                | 覆盖自动编排。元素类型为 `menu`、`brand`、`text`、`image`、`slot`、`divider` 或 `spacer`                                   |
| `navigation.align`                              | `inner`、`outer`、`even`、`center`             | 分组时默认靠内，未分组时靠外                                                                                               |
| `navigation.left`、`navigation.right`           | `Group`                                        | 独立的 `align`、`offsetX`、`offsetY`、`background`                                                                         |
| `navigation.gap`、`navigation.mirrorBackground` | 数字、布尔                                     | 工业模式默认 −12 和开启右侧图片镜像。普通模式间距使用 `appearance.menu.gap`                                                |

## 菜单与 ItemStyle

`menu.item` 是基础设置，`menu.levels[2]` 覆盖原始第 2 层，`menu.overrides['/ops/alerts']` 再覆盖指定项。业务层级从 1 开始。普通模式优先在 `appearance` 中设置分区和状态，层级及单项才使用下表做精细覆盖。

| 字段                                                              | 类型与作用                                                                                   |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `width`、`height`                                                 | 宽度为 `Length`，高度为数字。侧边导航基线高 42，顶部与混合 40，工业 44                       |
| `align`、`contentGap`                                             | 图标、文字、箭头整组的对齐方式 `start`、`center`、`end` 及内部间距                           |
| `showIcon`、`iconSize`                                            | 图标显示及尺寸，折叠时保留图标                                                               |
| `paddingLeft`、`paddingRight`、`paddingTop`、`paddingBottom`      | 四边内间距，单位 px                                                                          |
| `shape`、`clipPath`                                               | 矩形、圆角、平行四边形、梯形或自定义轮廓。具体枚举见[工业菜单](./industrial.md#调整工业菜单) |
| `fontFamily`、`fontSize`、`fontWeight`、`letterSpacing`、`italic` | 字体、字号、字重、字间距、斜体                                                               |
| `color`、`iconColor`、`opacity`、`background`                     | 普通态样式，透明度 0 至 1。这里的背景接收图层对象或数组                                      |
| `hover`、`active`、`disabled`                                     | 子对象可设上面四个普通态样式字段。禁用优先于选中，选中优先于悬停                             |

## LayoutStyle

常规实例读取 `config.appearance`。项目入口使用 `modes[普通模式].appearance`。同一层的 `dark` 和 `light` 只覆盖该明暗状态。默认值会跟随主题字号、圆角和颜色。

| 路径（省略 `appearance.`）                                       | 可用值与行为                                                                                                                                |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `preset`                                                         | `default`、`simple`、`rounded`、`compact`、`card`、`mist`、`brand`。详见[七种风格](./appearance.md#给整个项目换一种风格)                    |
| `layout.background`、`brand.background`                          | 整体与标题的 `Paint`                                                                                                                        |
| `header`、`sidebar`、`footer`、`popup`                           | `background`、`color`、`border`、`shadow`。弹出容器另有 `radius`                                                                            |
| `sidebar.margin`、`sidebar.padding`、`sidebar.radius`            | 数字或四元组。边距从上开始顺时针，圆角从左上开始顺时针。单值 `padding` 只设置左右，上下保留 7                                               |
| `sidebar.linkWorkspace`、`sidebar.collapsedPadding`              | 默认联动上下与外侧间距，折叠水平留白为 6                                                                                                    |
| `sidebar.collapsedMode`、`sidebar.collapsedBackground`           | 默认 `inherit`，`plain` 用主题底色，`custom` 用独立 `Paint`                                                                                 |
| `sidebar.borderSide`、`borderWidth`、`borderColor`、`shadowSize` | 侧栏边框可选 `right` 或 `all`。投影有 `small`、`medium`、`large` 三档                                                                       |
| `menu`、`topMenu`、`sideMenu`、`popupMenu`                       | 公共、顶部、侧边、弹出。可设字体、`radius`、`gap`。分区额外提供 `height`、`iconSize`、`showIcon`、`contentGap`                              |
| 菜单的 `normal`、`hover`、`active`、`disabled`                   | 文字 `color`、`iconColor`、`background`、`opacity`、`border`、`borderColor`、`shadow`。选中态支持 `indicator` 为 `none`、`left` 或 `bottom` |
| `tabs`                                                           | `style` 可选 `chrome`、`card`、`line`，`showClose` 可选 `always`、`hover`、`never`。可配 `showIcon`、间距、圆角、容器与悬停、选中颜色       |
| `content`                                                        | `background`、`radius`、`shadow`、`inset`。此处 `inset` 为外间距                                                                            |
| `transition`                                                     | `duration` 默认 240 ms，`page` 可选 `fade-slide`、`fade`、`none`，`menu` 可选 `expand`、`none`                                              |

## Paint 与 Layer

`Paint` 接受颜色字符串、单个图层或图层数组，`Background` 接受后两种。数组从底向上绘制，`[]` 清空已有背景。普通区域可直接使用 `'primary/12'`，工业菜单底色写作 `{ color: 'primary/12' }`。

| Layer 字段                              | 类型与默认行为                                                                           |
| --------------------------------------- | ---------------------------------------------------------------------------------------- |
| `color`、`image`                        | 图层底色和图片地址。可使用主题引用、Vite 图片导入或内置素材名                            |
| `gradient`                              | `{ angle?: number, colors: string[] }`，默认 90°，至少两个色标，和图片同时设置时优先图片 |
| `mask`、`maskOpacity`、`fadeMask`       | 图片或渐变上的颜色遮罩，浓度默认 0.4，可向下渐隐                                         |
| `size`、`position`、`repeat`            | 默认 `100% 100%`、`center` 和 `no-repeat`，保留比例时用 `cover` 或 `contain`             |
| `width`、`height`、`offsetX`、`offsetY` | `Length`，宽高默认 100%，从中心向右和向下为正偏移                                        |
| `opacity`、`scale`、`rotate`、`blur`    | 透明度 0 至 1、缩放倍数、旋转角度、模糊半径 px                                           |
| `flipX`、`flipY`                        | 水平与垂直翻转，默认关闭                                                                 |
