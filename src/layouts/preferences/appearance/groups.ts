/**
 * @file 普通布局外观控件的定义与区域可见性，编辑器按权限筛选完整路径。
 * @author SGJ
 */
import { menu as geometry, number, select, toggle, typography } from '../fields/definitions'

import type { MenuArea, StylePreset } from '../../styles/model'
import type { LayoutConfig } from '../../types'
import type { Field } from '../fields/definitions'

/** 预设缩略图的名称，实际差异由样式模块维护。 */
export const names: Record<StylePreset, string> = {
  default: '经典',
  simple: '简约',
  rounded: '圆润',
  compact: '紧凑',
  card: '卡片',
  mist: '清透',
  brand: '品牌',
}
/** 将区域内的相对字段扩展为完整外观路径。 */
function fields(area: string, items: Field[]) {
  return items.map((f) => ({ ...f, key: `appearance.${area}.${f.key}` }))
}
/** 文字、边线等单色字段复用主题选择器。 */
function color(key: string, label: string): Field {
  return {
    key,
    label,
    kind: 'color',
    help: '选择跟随主题切换的颜色，或指定固定颜色与业务 CSS 变量。',
  }
}
/** 常用的非负像素尺寸。 */
function px(key: string, label: string, help: string, max = 48): Field {
  return { ...number(key, label, help, 0, max), unit: 'px' }
}

const background: Field = {
  ...color('background', '背景颜色'),
  kind: 'paint',
  help: '直接调色，或点图层按钮设置图片、渐变和多层背景。',
}
const text = color('color', '文字颜色')
const shadow = toggle('shadow', '投影', '在区域边缘绘制轻微阴影，突出层次。')
const surface = [
  background,
  text,
  toggle('border', '分隔线', '显示区域与相邻内容之间的边线。'),
  shadow,
]
const radius = px('radius', '圆角', '设置边角的弧度，0 为直角。')
const gap = px('gap', '间距', '相邻项目之间的距离。', 100)
const states = { normal: '普通', hover: '悬停', active: '选中', disabled: '禁用' }

/** 菜单支持四种状态，标签普通外观由标签栏本身控制。 */
function stateFields(area: 'menu' | MenuArea | 'tabs') {
  return (Object.keys(states) as (keyof typeof states)[])
    .filter((key) => area !== 'tabs' || key === 'hover' || key === 'active')
    .map((key) => ({
      key,
      label: states[key],
      fields: fields(`${area}.${key}`, [
        text,
        area === 'tabs' ? color('background', '背景颜色') : background,
        ...(area !== 'tabs'
          ? [
              color('iconColor', '图标颜色'),
              toggle('border', '菜单边框', '为当前状态的菜单项绘制细边框。', false),
              color('borderColor', '边框颜色'),
              shadow,
              number(
                'opacity',
                '整体透明度',
                '同时作用于文字、图标和背景，1 为完全不透明。',
                0,
                1,
                1,
                0.05,
              ),
            ]
          : []),
        ...(area !== 'tabs' && key === 'active'
          ? [
              select('indicator', '选中标识', '给选中的菜单添加一条与文字同色的标识线。', {
                none: '无',
                left: '左侧竖线',
                bottom: '底部横线',
              }),
            ]
          : []),
      ]),
    }))
}

/** 视觉区域独立于导航数据结构，未设置的字段继承公共菜单。 */
export const menuAreas = {
  menu: '公共',
  topMenu: '顶部',
  sideMenu: '侧边',
  popupMenu: '弹出',
} as const
/** 隐藏没有渲染的区域，并在切换白名单后重新计算可操作状态。 */
export function appearanceGroups(config: LayoutConfig, can: (path: string) => boolean) {
  if (config.mode === 'industrial') return []
  const side =
    (config.mode === 'sidebar' || config.mode === 'mixed') && config.sidebar?.enabled !== false
  const header = config.header?.enabled !== false
  const menu = side || (header && config.mode !== 'sidebar')
  const available = (field: Field) =>
    can(field.key) || (field.kind === 'paint' && can(`${field.key}.color`))
  return [
    ...Object.entries(menuAreas).map(([area, label]) => ({
      title: area === 'menu' ? '菜单' : `${label}菜单`,
      menuArea: area as keyof typeof menuAreas,
      visible:
        area === 'topMenu'
          ? header && config.mode !== 'sidebar'
          : area === 'sideMenu'
            ? side
            : menu,
      fields: fields(area, [
        ...(config.menu?.item?.shape === 'rounded' || area === 'popupMenu' ? [radius] : []),
        gap,
        ...[
          ...typography,
          ...(area === 'menu'
            ? []
            : geometry.filter((f) => /\.(height|iconSize|showIcon|contentGap)$/.test(f.key))),
        ]
          .filter((f) => f.kind !== 'color')
          .map((f) => ({ ...f, key: f.key.slice('menu.item.'.length) })),
      ]),
      states: stateFields(area as 'menu' | MenuArea),
    })),
    { title: '整体背景', visible: true, fields: fields('layout', [background]) },
    {
      title: '标题背景',
      visible:
        (side || header) && config.brand?.enabled !== false && config.brand?.position !== false,
      fields: fields('brand', [background]),
    },
    { title: '弹出菜单容器', visible: menu, fields: fields('popup', [...surface, radius]) },
    {
      title: '侧边栏',
      visible: side,
      fields: fields('sidebar', [
        ...surface,
        {
          key: 'margin',
          kind: 'edges',
          label: '外间距',
          help: '侧栏与顶部、内容区、底部和左侧的距离。',
        },
        toggle('linkWorkspace', '联动工作区', '同步工作区上下及右侧留白，使标签页和侧栏对齐。'),
        { key: 'padding', kind: 'edges', label: '内边距', help: '菜单列表到侧栏四边的距离。' },
        {
          key: 'radius',
          kind: 'edges',
          label: '侧栏圆角',
          help: '按左上、右上、右下、左下调整圆角。',
        },
        select(
          'collapsedMode',
          '折叠背景',
          '折叠后沿用展开背景，或改用无图的主题底色和独立背景。',
          { inherit: '继承展开样式', plain: '主题底色', custom: '独立设置' },
        ),
        { ...background, key: 'collapsedBackground', label: '折叠底图' },
        px('collapsedPadding', '折叠留白', '折叠为图标时的水平留白。', 24),
        select('borderSide', '边框位置', '显示右侧分隔线或完整边框。', {
          right: '仅右侧',
          all: '四周',
        }),
        color('borderColor', '边框颜色'),
        px('borderWidth', '边框宽度', '设置边框粗细。', 8),
        select('shadowSize', '投影强度', '控制边缘投影范围。', {
          small: '轻微',
          medium: '普通',
          large: '明显',
        }),
      ]),
    },
    { title: '顶部栏', visible: header, fields: fields('header', surface) },
    {
      title: '标签页',
      visible: config.tabbar?.enabled !== false,
      fields: fields('tabs', [
        select('style', '标签样式', '选择浏览器弧边、独立卡片或底部下划线。', {
          chrome: '浏览器',
          card: '卡片',
          line: '下划线',
        }),
        radius,
        gap,
        toggle('showIcon', '显示图标', '在标签文字前显示路由图标。'),
        select('showClose', '关闭按钮', '控制非固定标签的关闭按钮，右键操作始终可用。', {
          always: '始终显示',
          hover: '悬停显示',
          never: '隐藏',
        }),
        ...surface,
      ]),
      states: stateFields('tabs'),
    },
    {
      title: '内容区域',
      visible: true,
      fields: fields('content', [
        background,
        px('inset', '外边距', '在内容容器之外留白，区别于布局中的内容内边距。'),
        radius,
        shadow,
      ]),
    },
    { title: '页脚', visible: !!config.footer?.enabled, fields: fields('footer', surface) },
    {
      title: '动画',
      visible: true,
      fields: fields('transition', [
        {
          ...number(
            'duration',
            '基础时长',
            '页面切换时长，菜单和标签动效按比例缩放。0 关闭过渡。',
            0,
            1000,
            240,
            10,
          ),
          unit: 'ms',
        },
        select('page', '页面切换', '页面进入时的动效，遵循系统减少动态效果偏好。', {
          'fade-slide': '滑动淡入',
          fade: '淡入',
          none: '关闭',
        }),
        ...(menu
          ? [
              select('menu', '菜单过渡', '控制菜单展开、折叠及悬停时的过渡。', {
                expand: '展开',
                none: '关闭',
              }),
            ]
          : []),
      ]),
    },
  ]
    .filter((group) => group.visible)
    .map((group) => ({
      title: group.title,
      menuArea: 'menuArea' in group ? group.menuArea : undefined,
      fields: group.fields.filter(available),
      states:
        group.states
          ?.map((state) => ({ ...state, fields: state.fields.filter(available) }))
          .filter((state) => state.fields.length) ?? [],
    }))
    .filter((group) => group.fields.length || group.states.length)
}

/** 编辑对象与实际字段组分开，四类菜单共享一个入口。 */
export type AppearanceGroup = ReturnType<typeof appearanceGroups>[number]
const targets = [
  ['整体背景', '整体布局', 'M3 4h18v16H3z M3 9h18M9 9v11'],
  ['顶部栏', '顶部栏', 'M3 4h18v16H3z M3 10h18M7 7h5'],
  ['侧边栏', '侧边栏', 'M3 4h18v16H3zM10 4v16M6 8h1m-1 4h1'],
  ['标题背景', '系统标题', 'M5 7V4h14v3M12 4v16M8 20h8'],
  ['菜单', '菜单项', 'M4 6h2m4 0h10M4 12h2m4 0h10M4 18h2m4 0h10'],
  ['弹出菜单容器', '弹出容器', 'M4 4h16v5H4zM4 12h16v8H4zM8 16h4'],
  ['标签页', '标签页', 'M3 9V4h8l2 5h8v11H3zM3 9h10M16 5h4'],
  ['内容区域', '内容区', 'M3 4h18v16H3zM7 9h10M7 13h7'],
  ['页脚', '页脚', 'M3 4h18v16H3zM3 14h18M10 17h4'],
  ['动画', '动画', 'M13 4l8 8-8 8M5 4l8 8-8 8'],
] as const

/** 按权限和区域显隐过滤对象，菜单下仅保留开放的范围。 */
export function appearanceTargets(groups: AppearanceGroup[]) {
  return targets.flatMap(([title, label, icon]) => {
    const options = groups.filter((group) =>
      group.menuArea ? title === '菜单' : group.title === title,
    )
    return options.length ? [{ title, label, icon, options }] : []
  })
}

/** 侧边栏按用途划分小节，未授权或隐藏的控件不会留下空标题。 */
export function baseSections(group: AppearanceGroup, fields: Field[]) {
  if (group.title !== '侧边栏')
    return fields.length
      ? [{ title: group.menuArea || group.states.length ? '基础样式' : group.title, fields }]
      : []
  const sections = [
    { title: '背景与文字', names: ['background', 'color'] },
    { title: '间距与圆角', names: ['margin', 'linkWorkspace', 'padding', 'radius'] },
    {
      title: '边框与阴影',
      names: ['border', 'borderSide', 'borderColor', 'borderWidth', 'shadow', 'shadowSize'],
    },
    { title: '折叠样式', names: ['collapsedMode', 'collapsedBackground', 'collapsedPadding'] },
  ]
  return sections
    .map(({ title, names }) => ({
      title,
      fields: names.flatMap((name) => fields.filter((f) => f.key === `appearance.sidebar.${name}`)),
    }))
    .filter((section) => section.fields.length)
}

/** 同一编辑范围内的同名交互属性。仅有部分权限时不提供批量写入。 */
export function statePeers(path: string, can: (key: string) => boolean): string[] {
  const match =
    /^(appearance\.(?:(?:dark|light)\.)?(menu|topMenu|sideMenu|popupMenu|tabs))\.(normal|hover|active|disabled)\.(\w+)$/.exec(
      path,
    )
  if (!match || match[4] === 'indicator') return []
  const keys = match[2] === 'tabs' ? ['hover', 'active'] : Object.keys(states)
  const paths = keys.map((state) => `${match[1]}.${state}.${match[4]}`)
  return paths.every(can) ? paths : []
}
