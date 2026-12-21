/**
 * @file 布局偏好字段的控件、范围、默认值及帮助文案。
 * @author SGJ
 */
import type { LayoutMode } from '../../types'
/** 偏好面板用于生成单个控件的字段定义。 */
export interface Field {
  /** 读写布局配置使用的点分路径。 */
  key: string
  /** 控件旁显示的名称。 */
  label: string
  /** 问号提示中展示的用途与限制。 */
  help: string
  /** 决定控件类型及输入值转换方式。 */
  kind: 'switch' | 'number' | 'length' | 'text' | 'color' | 'select' | 'edges' | 'paint'
  /** 允许的最小数值。 */
  min?: number
  /** 允许的最大数值。 */
  max?: number
  /** 每次加减操作的变化量。 */
  step?: number
  /** 配置缺失时用于展示的值。 */
  fallback?: string | number | boolean
  /** 数值控件旁显示的单位。 */
  unit?: string
  /** 下拉选项的配置值与显示名称映射。 */
  choices?: Record<string, string>
}
/** 构造带默认状态的开关字段。 */
export const toggle = (key: string, label: string, help: string, fallback = true): Field => ({
  key,
  label,
  help,
  kind: 'switch',
  fallback,
})
/** 构造带范围、步长和回退值的数字字段。 */
export const number = (
  key: string,
  label: string,
  help: string,
  min = -4096,
  max = 4096,
  fallback = 0,
  step = 1,
): Field => ({
  key,
  label,
  help,
  kind: 'number',
  min,
  max,
  step,
  fallback,
  unit: /\.(height|width|collapsedWidth|fontSize|iconSize|contentGap|letterSpacing|padding\w*)$/.test(
    key,
  )
    ? 'px'
    : undefined,
})
/** 构造支持像素或百分比的长度字段。 */
const length = (key: string, label: string, help: string, fallback?: string | number): Field => ({
  key,
  label,
  help,
  kind: 'length',
  fallback,
})
/** 构造自由文本字段。 */
const text = (key: string, label: string, help: string): Field => ({
  key,
  label,
  help,
  kind: 'text',
})
/** 构造颜色编辑字段。 */
const color = (key: string, label: string, help: string): Field => ({
  key,
  label,
  help,
  kind: 'color',
})
/** 构造固定选项的选择字段。 */
export const select = (
  key: string,
  label: string,
  help: string,
  choices: Record<string, string>,
  fallback?: string,
): Field => ({ key, label, help, kind: 'select', choices, fallback })
/** 布局模式对应的中文名称。 */
export const modeNames: Record<LayoutMode, string> = {
  sidebar: '侧边导航',
  horizontal: '顶部导航',
  mixed: '混合导航',
  industrial: '工业布局',
  screen: '全屏内容',
}
/** 模式缩略图的使用场景说明。 */
export const modeHints: Record<LayoutMode, string> = {
  sidebar: '在左侧展开多级菜单，顶部显示当前路径。',
  horizontal: '将全部导航放在顶部，留出更宽的内容区。',
  mixed: '顶部切换一级菜单，左侧显示系统标题和下级菜单。',
  industrial: '以标题为中心排列两组菜单，支持装饰图层和状态联动。',
  screen: '隐藏导航和标签栏，仅展示内容。通过右侧齿轮返回其他模式。',
}
/** 各布局区域的显示开关。 */
export const visibility = [
  select(
    'header.placement',
    '顶栏位置',
    '通栏顶栏横跨窗口，侧栏从顶栏下方开始。',
    { inset: '侧栏右侧', full: '顶部通栏' },
    'inset',
  ),
  toggle(
    'sidebar.detached',
    '分离式侧栏',
    '为侧栏增加留白、圆角与阴影，外观中的单项设置优先。',
    false,
  ),
  toggle('header.enabled', '顶部栏', '显示页面上方的导航区域。隐藏后设置按钮移至右侧。'),
  toggle('sidebar.enabled', '侧边栏', '显示左侧菜单，窄屏下使用抽屉。'),
  toggle('sidebar.collapsed', '默认折叠', '进入页面时仅显示菜单图标。', false),
  toggle('breadcrumb.enabled', '面包屑', '在顶部展示从父菜单到当前页的路径。'),
  toggle('tabbar.enabled', '标签栏', '显示最近访问的页面，隐藏时仍保留已打开的标签。'),
  toggle('footer.enabled', '页脚', '在内容底部显示页脚插槽或系统名称。', false),
  toggle(
    'content.keepAlive',
    '页面缓存',
    '保留最近访问页面的表单和筛选条件，关闭或刷新标签后释放。',
    false,
  ),
]
/** 区域尺寸、留白和内容缓存设置。 */
export const dimensions = [
  number('header.height', '顶部高度', '顶部导航区域的像素高度。', 40, 180, 50),
  number('sidebar.width', '侧栏宽度', '侧栏展开时的像素宽度。', 144, 480, 224),
  number('sidebar.collapsedWidth', '折叠宽度', '侧栏收起时保留的像素宽度。', 44, 120, 60),
  number('tabbar.height', '标签高度', '标签栏占用的像素高度。', 30, 80, 38),
  number('content.padding', '内容边距', '页面与布局边界之间的留白，单位为像素。', 0, 96, 16),
  number('content.maxCache', '缓存上限', '超出数量后释放最早访问的页面缓存。', 1, 100, 10),
]
/** 菜单分组、间距与排列规则。 */
export const navigation = [
  {
    ...number(
      'navigation.gap',
      '菜单间距',
      '负值让相邻斜边重叠。建议从菜单宽度的负 10% 开始。',
      -240,
      100,
      6,
    ),
    unit: 'px',
  },
  toggle(
    'navigation.mirrorBackground',
    '左右镜像',
    '翻转右侧菜单装饰和斜边，保留文字方向。',
    false,
  ),
  select(
    'navigation.extraSide',
    '奇数多一项',
    '自动分组时，把多出的一项放到哪一侧。',
    { left: '左侧', right: '右侧' },
    'left',
  ),
  {
    ...number('navigation.split', '左侧数量', '指定标题前的菜单数量，清空恢复自动平分。', 0, 100),
    fallback: undefined,
  },
]
/** 菜单项的尺寸、轮廓和内容对齐。 */
export const menu = [
  select(
    'menu.item.shape',
    '菜单形状',
    '更改菜单按钮的轮廓。',
    {
      rounded: '圆角',
      rectangle: '矩形',
      parallelogram: '平行四边形',
      trapezoid: '梯形',
      custom: '自定义',
    },
    'rounded',
  ),
  text(
    'menu.item.clipPath',
    '自定义裁剪',
    '填写 CSS clip-path，例如 polygon(0 0,100% 0,90% 100%,0 100%)。',
  ),
  { ...length('menu.item.width', '菜单宽度', '顶部菜单的单项宽度，清空后随内容变化。'), min: 1 },
  number('menu.item.height', '菜单高度', '每个菜单按钮的像素高度。', 24, 160, 42),
  select('menu.item.align', '内容对齐', '文字、图标和展开箭头作为整体对齐。', {
    start: '靠左',
    center: '居中',
    end: '靠右',
  }),
  {
    ...number('menu.item.contentGap', '元素间距', '控制图标、文字和箭头之间的距离。', 0, 64),
    fallback: undefined,
  },
  toggle('menu.item.showIcon', '显示图标', '隐藏菜单图标，折叠侧栏仍保留图标。'),
  number('menu.item.iconSize', '图标大小', '菜单图标的宽高。', 8, 72, 16),
]
/** 菜单内容四个方向的内边距。 */
export const paddingFields = [
  number('menu.item.paddingTop', '上内边距', '增加上方留白，将内容向下移动。', 0, 120),
  number('menu.item.paddingRight', '右内边距', '调整内容距离右边缘的距离。', 0, 320),
  number('menu.item.paddingBottom', '下内边距', '增加下方留白，将内容向上移动。', 0, 120),
  number('menu.item.paddingLeft', '左内边距', '调整内容距离左边缘的距离。', 0, 320),
]
/** 菜单文字和图标的排版设置。 */
export const typography = [
  text('menu.item.fontFamily', '字体', '填写本机字体名，例如 Microsoft YaHei，清空后跟随主题。'),
  number('menu.item.fontSize', '菜单字号', '菜单文字的像素大小。', 10, 72, 14),
  number('menu.item.fontWeight', '字重', '从细体到粗体，实际效果取决于字体。', 100, 900, 400, 100),
  number('menu.item.letterSpacing', '字间距', '调整相邻文字间的距离。', -5, 32, 0, 0.5),
  toggle('menu.item.italic', '斜体', '对菜单文字使用倾斜字形。', false),
  color('menu.item.color', '文字颜色', '菜单默认文字颜色。'),
]
/** 生成指定侧菜单组的对齐和偏移字段。 */
export const group = (side: 'left' | 'right') => [
  select(
    `navigation.${side}.align`,
    '菜单排列',
    '调整这组菜单在可用空间内的分布。',
    { inner: '靠近标题', outer: '靠近两端', center: '居中', even: '均匀分布' },
    'inner',
  ),
  length(`navigation.${side}.offsetX`, '水平偏移', '正值向右，负值向左。', 0),
  length(`navigation.${side}.offsetY`, '垂直偏移', '正值向下，负值向上。', 0),
]
/** 指定插入序号时，抽屉用数字控件继续编辑同一个标题位置字段。 */
export const positionField: Field = {
  key: 'brand.position',
  label: '菜单序号',
  kind: 'number',
  min: 0,
  help: '标题放在第几个菜单后，0 表示放在最前面。',
}
/** 系统标题的内容、位置与文字样式。 */
export const brand = [
  toggle('brand.enabled', '显示标题', '控制标题、标志和标题装饰的显示。'),
  text('brand.title', '系统名称', '显示在系统标志旁的文字。'),
  select(
    'brand.position',
    '标题位置',
    '居中时自动拆分菜单，也可指定标题前的菜单数量。',
    { start: '左侧', center: '居中', end: '右侧', index: '指定序号' },
    'start',
  ),
  length('brand.width', '标题宽度', '控制标题占用的导航空间。'),
  {
    ...number('brand.height', '标题高度', '单独设置标题高度，清空后与顶部栏一致。', 1, 300),
    fallback: undefined,
  },
  number('brand.text.fontSize', '标题字号', '标题文字大小，单位为像素。', 10, 96, 18),
  number('brand.text.fontWeight', '字重', '数值越大字形越粗。', 100, 900, 600, 100),
  number('brand.text.letterSpacing', '字间距', '标题相邻字符的像素间距。', -5, 40),
  color('brand.text.color', '文字颜色', '标题颜色，清空后跟随主题。'),
  length('brand.text.offsetX', '文字横移', '仅水平移动文字，不移动标题背景。', 0),
  length('brand.text.offsetY', '文字纵移', '仅垂直移动文字，不移动标题背景。', 0),
  text('brand.logo', '标志地址', '输入图片 URL 或使用下方按钮上传标志。'),
]
/** 将页面区域名称映射到配置路径。 */
export const regions: Record<string, string> = {
  布局: '',
  顶部导航: 'header',
  系统标题: 'brand',
  左侧菜单组: 'navigation.left',
  右侧菜单组: 'navigation.right',
  菜单项: 'menu.item',
  标签页: 'tabbar',
  内容区域: 'content',
  页脚: 'footer',
}
/** 背景图层的素材、填充与变换字段。 */
export const layerFields = [
  text('image', '图片地址', '使用当前项目可以访问的图片地址。'),
  color('color', '背景颜色', '设置图片下方的底色，清空后透明。'),
  select(
    'size',
    '填充方式',
    '拉伸填满区域，等比覆盖可能裁切，完整显示保留比例。',
    { '100% 100%': '拉伸填满', cover: '等比覆盖', contain: '完整显示', auto: '原始大小' },
    '100% 100%',
  ),
  select(
    'position',
    '对齐位置',
    '决定图片在背景层中的对齐基准。',
    { center: '居中', top: '顶部', bottom: '底部', left: '左侧', right: '右侧' },
    'center',
  ),
  select(
    'repeat',
    '平铺方式',
    '图片小于背景区域时是否重复。',
    { 'no-repeat': '不平铺', repeat: '平铺', 'repeat-x': '水平平铺', 'repeat-y': '垂直平铺' },
    'no-repeat',
  ),
  length('width', '图层宽度', '相对所属区域的宽度，支持像素或百分比。', '100%'),
  length('height', '图层高度', '相对所属区域的高度，支持像素或百分比。', '100%'),
  length('offsetX', '水平偏移', '正值向右，负值向左。', 0),
  length('offsetY', '垂直偏移', '正值向下，负值向上。', 0),
  number('opacity', '透明度', '0 为透明，1 为完全不透明。', 0, 1, 1, 0.05),
  number('scale', '缩放', '以图层中心为基准缩放，1 为原始大小。', 0, 10, 1, 0.05),
  { ...number('rotate', '旋转角度', '正值顺时针，负值逆时针，单位为度。', -360, 360), unit: '°' },
  toggle('flipX', '水平翻转', '沿竖直中线镜像此图层。', false),
  toggle('flipY', '垂直翻转', '沿水平中线镜像此图层。', false),
]
/** 菜单交互状态的外观覆盖字段。 */
export const statusFields = [
  color('color', '状态文字', '单独设置当前状态下的菜单文字颜色。'),
  number('opacity', '整体透明度', '同时调整菜单文字和底图的不透明度。', 0, 1, 1, 0.05),
]
