/**
 * @file 与工业导航底图配套的工业蓝皮肤。
 * @author SGJ
 */
import { defineTheme } from '../../core/theme/define'

// 与金属拉丝导航搭配。选中、聚焦和按钮状态继续由主题系统随主色推导。
export default defineTheme({
  /** 主题选择器中的显示名称。 */
  name: '工业蓝',
  /** 交互主色，允许用户在主题设置中覆盖。 */
  primary: '#38BDF8',
  /** 仅深色模式采用下列色板，未声明的颜色继承公共配置。 */
  dark: {
    /** 页面最底层的深蓝底色。 */
    background: '#061326',
    /** 卡片、输入框等内容容器的底色。 */
    surface: '#0C203A',
    /** 弹窗和下拉浮层的底色。 */
    elevated: '#112C4B',
    /** 主要正文和标题文字。 */
    text: '#EAF6FF',
    /** 辅助文字和次要信息。 */
    secondary: '#ACC9E4',
    /** 禁用状态的文字颜色。 */
    disabled: '#6886A5',
    /** 控件常规边框。 */
    border: '#2B5076',
    /** 内容区与列表分隔线。 */
    divider: '#1D3A59',
    /** 普通项目的悬停底色。 */
    hover: '#17395B',
    /** 信息类反馈的语义色。 */
    info: '#70C8FF',
  },
})
