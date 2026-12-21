/**
 * @file 布局区域、导航元素、菜单外观和图层的配置约定。
 * @author SGJ
 */
import type { LayoutStyle } from './styles/model'
import type { IconValue } from '@/components/icons'

/** 数值按像素处理，字符串保留 CSS 长度单位。 */
export type Length = number | string
/** 线性渐变，角度按 CSS 方向，节点可引用主题色。 */
export interface Gradient {
  angle?: number
  colors: string[]
}
/** 一个独立绘制的背景层，所有变换只影响该层。 */
export interface Layer {
  /** 内置素材标识、本地数据地址或图片 URL。 */
  image?: string
  /** 渐变与图片二选一，图片优先。 */
  gradient?: Gradient
  /** 覆盖图片或渐变的主题色遮罩。 */
  mask?: string
  /** 遮罩的不透明度。 */
  maskOpacity?: number
  /** 遮罩向底部渐隐。 */
  fadeMask?: boolean
  /** 仅模糊背景图层，单位 px。 */
  blur?: number
  /** 图片下方的填充色。 */
  color?: string
  /** CSS 背景尺寸，默认拉伸到图层宽高。 */
  size?: string
  /** 图片在图层内的对齐位置，默认居中。 */
  position?: string
  /** 图片平铺方向，默认不平铺。 */
  repeat?: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y'
  /** 图层宽度，默认占满所属区域。 */
  width?: Length
  /** 图层高度，默认占满所属区域。 */
  height?: Length
  /** 相对中心的水平偏移，正值向右。 */
  offsetX?: Length
  /** 相对中心的垂直偏移，正值向下。 */
  offsetY?: Length
  /** 图层不透明度，0 为透明，1 为不透明。 */
  opacity?: number
  /** 等比缩放倍数，默认 1。 */
  scale?: number
  /** 顺时针旋转角度，单位为度。 */
  rotate?: number
  /** 水平翻转，与菜单组镜像叠加时相互抵消。 */
  flipX?: boolean
  /** 垂直翻转图层。 */
  flipY?: boolean
}
/** 单层背景或按从底到顶顺序排列的图层。 */
export type Background = Layer | Layer[]
/** 普通布局可用颜色简写，也可直接指定图层。 */
export type Paint = string | Background
/** 可独立控制显示和背景的布局区域。 */
export interface Region {
  /** 区域独立的背景图层。 */
  background?: Background
  /** 区域高度，单位为像素。 */
  height?: number
  /** 控制区域是否显示，缺省时遵循布局模式。 */
  enabled?: boolean
}
/** 系统标识、标题及其容器。 */
export interface Brand extends Region {
  /** 展示的系统名称。 */
  title?: string
  /** 标识图片地址。 */
  logo?: string
  /** 数字表示插在第几个菜单之后，0 放在最前，false 隐藏。 */
  position?: 'start' | 'center' | 'end' | 'sidebar' | number | false
  /** 标题容器宽度。 */
  width?: Length
  /** 标题文字样式，偏移不影响背景。 */
  text?: {
    /** 字号，单位为像素。 */
    fontSize?: number
    /** CSS 数字字重。 */
    fontWeight?: number
    /** 字符间距，单位为像素。 */
    letterSpacing?: number
    /** 标题文字颜色。 */
    color?: string
    /** 文字水平偏移，正值向右。 */
    offsetX?: Length
    /** 文字垂直偏移，正值向下。 */
    offsetY?: Length
  }
}
/** 可递归嵌套的导航节点。 */
export interface LayoutMenuItem {
  /** 菜单唯一键，用于选中、分组和逐项样式。 */
  key: string
  /** 菜单显示名称。 */
  title: string
  /** 图标组件可识别的名称。 */
  icon?: IconValue
  /** 禁用后不可选择。 */
  disabled?: boolean
  /** 下一级菜单，缺省时为叶子。 */
  children?: LayoutMenuItem[]
}
/** 自定义导航序列中的菜单、文本、图片、插槽或结构元素。 */
export type ElementSpec =
  | {
      /** 引用菜单树中的现有节点。 */
      type: 'menu'
      /** 目标菜单的唯一键。 */
      key: string
    }
  | {
      /** 插入独立文字。 */
      type: 'text'
      /** 直接显示的文字内容。 */
      text: string
    }
  | {
      /** 插入独立图片。 */
      type: 'image'
      /** 图片资源地址。 */
      src: string
      /** 图片替代说明。 */
      alt?: string
    }
  | {
      /** 使用外部提供的具名插槽。 */
      type: 'slot'
      /** 对应的插槽名。 */
      name: string
    }
  | {
      /** 插入系统标题、分隔线或弹性留白。 */
      type: 'brand' | 'divider' | 'spacer'
    }
/** 菜单组靠内、靠外、均分或居中排列。 */
export type Align = 'inner' | 'outer' | 'even' | 'center'
/** 单侧菜单组的定位与背景。 */
export interface Group {
  /** 覆盖导航公共对齐规则。 */
  align?: Align
  /** 整组水平偏移。 */
  offsetX?: Length
  /** 整组垂直偏移。 */
  offsetY?: Length
  /** 位于菜单项下方的组背景。 */
  background?: Background
}
/** 顶部菜单编排和左右组布局。 */
export interface Navigation {
  /** 自动平分、指定左侧数量、按键分割或手动列出两组。 */
  split?:
    | 'auto'
    | number
    | {
        /** 在该菜单之后分割。 */
        after: string
      }
    | {
        /** 按顺序放置到左侧的菜单键。 */
        left: string[]
        /** 按顺序放置到右侧的菜单键，剩余项追加在末尾。 */
        right: string[]
      }
  /** 自动平分时奇数个菜单中多出的一项归属，默认左侧。 */
  extraSide?: 'left' | 'right'
  /** 显式元素序列，提供后优先于自动编排。 */
  items?: ElementSpec[]
  /** 左右菜单组共用的对齐方式。 */
  align?: Align
  /** 相邻菜单间距，单位为像素，工业模式允许负值。 */
  gap?: number
  /** 水平镜像右侧菜单背景，文字方向保持不变。 */
  mirrorBackground?: boolean
  /** 左侧菜单组覆盖设置。 */
  left?: Group
  /** 右侧菜单组覆盖设置。 */
  right?: Group
  /** 导航区域的背景。 */
  background?: Background
}
/** 菜单普通状态和各交互状态共用的外观字段。 */
export interface Appearance {
  /** 当前状态的图层，省略时继承普通背景。 */
  background?: Background
  /** 图标支持主题色或固定色。 */
  iconColor?: string
  /** 当前状态的文字颜色。 */
  color?: string
  /** 菜单项不透明度，范围为 0 到 1。 */
  opacity?: number
}
/** 菜单项尺寸、排版与交互状态。 */
export interface ItemStyle extends Appearance {
  /** 菜单字体族，可提供回退字体。 */
  fontFamily?: string
  /** 菜单字号，单位为像素。 */
  fontSize?: number
  /** 菜单数字字重。 */
  fontWeight?: number
  /** 字间距，单位为像素。 */
  letterSpacing?: number
  /** 是否使用斜体。 */
  italic?: boolean
  /** 图标尺寸，单位为像素。 */
  iconSize?: number
  /** 是否展示图标，折叠时仍保留图标。 */
  showIcon?: boolean
  /** 图标、文字和箭头之间的像素间距。 */
  contentGap?: number
  /** 控制菜单内部整组内容的对齐方式。 */
  align?: 'start' | 'center' | 'end'
  /** 左内边距，单位为像素。 */
  paddingLeft?: number
  /** 右内边距，单位为像素。 */
  paddingRight?: number
  /** 上内边距，单位为像素。 */
  paddingTop?: number
  /** 下内边距，单位为像素。 */
  paddingBottom?: number
  /** 菜单项宽度，支持像素或 CSS 长度。 */
  width?: Length
  /** 菜单项高度，单位为像素。 */
  height?: number
  /** 菜单轮廓，工业横向菜单有背景图时由图片决定。 */
  shape?: 'rectangle' | 'rounded' | 'parallelogram' | 'trapezoid' | 'custom'
  /** 自定义轮廓使用的 CSS 裁剪路径。 */
  clipPath?: string
  /** 悬停或键盘聚焦时的外观。 */
  hover?: Appearance
  /** 当前选中路径的外观，优先于悬停。 */
  active?: Appearance
  /** 禁用时的外观，优先级最高。 */
  disabled?: Appearance
}
/** 可用布局模式，也是预设与偏好草稿的索引。 */
export type LayoutMode = 'sidebar' | 'horizontal' | 'mixed' | 'industrial' | 'screen'
/** 应用传入的布局配置，未指定字段继承对应模式默认值。 */
export interface LayoutConfig {
  /** 普通模式的局部外观，优先于项目默认样式。 */
  appearance?: LayoutStyle
  /** 选择布局预设，默认为侧边导航。 */
  mode?: LayoutMode
  /** 整个布局的底层背景。 */
  background?: Background
  /** 标题与系统标识配置。 */
  brand?: Brand
  /** 顶部导航编排规则。 */
  navigation?: Navigation
  /** 菜单公共外观及逐项覆盖。 */
  menu?: {
    /** 所有菜单项的基础样式。 */
    item?: ItemStyle
    /** 按原始菜单树层级覆盖，从 1 开始。 */
    levels?: Record<number, ItemStyle>
    /** 按菜单唯一键覆盖公共样式。 */
    overrides?: Record<string, ItemStyle>
  }
  /** 顶部栏的高度、显示和背景。 */
  header?: Region & {
    /** 侧边和混合导航可让顶栏横跨整个窗口。 */
    placement?: 'inset' | 'full'
  }
  /** 侧栏显示与折叠尺寸。 */
  sidebar?: Region & {
    /** 分离式采用独立圆角和留白，可由外观字段逐项覆盖。 */
    detached?: boolean
    /** 展开宽度，单位为像素。 */
    width?: number
    /** 折叠宽度，单位为像素。 */
    collapsedWidth?: number
    /** 初始是否折叠。 */
    collapsed?: boolean
  }
  /** 面包屑区域。 */
  breadcrumb?: Region
  /** 路由标签栏。 */
  tabbar?: Region
  /** 底部信息区域。 */
  footer?: Region
  /** 页面内容区与路由缓存策略。 */
  content?: Region & {
    /** 内容区内边距，单位为像素。 */
    padding?: number
    /** 是否保留已访问页面实例。 */
    keepAlive?: boolean
    /** 最多缓存的页面数量。 */
    maxCache?: number
  }
}
