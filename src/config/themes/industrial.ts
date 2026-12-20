import { defineTheme } from '../../core/theme/define'

// 与金属拉丝导航搭配。选中、聚焦和按钮状态继续由主题系统随主色推导。
export default defineTheme({
  name: '工业蓝',
  primary: '#38BDF8',
  dark: {
    background: '#061326',
    surface: '#0C203A',
    elevated: '#112C4B',
    text: '#EAF6FF',
    secondary: '#ACC9E4',
    disabled: '#6886A5',
    border: '#2B5076',
    divider: '#1D3A59',
    hover: '#17395B',
    info: '#70C8FF',
  },
})
