import { defineTheme } from '../define'

/**
 * 蓝色皮肤，也是完整配置示例。只需 name 和 primary 就能使用。
 * 可选项默认注释掉，方便直接复制。相同层级的 light、dark、components 各写一次。
 * 只改局部时请省略其他字段。写死的颜色不会随用户自定义主色重新计算。
 */
export default defineTheme({
  // 中文名称用于面板提示。存储使用 index.ts 里的注册键，改显示名不会丢偏好。
  name: '蓝色',
  // 六位 HEX，不支持缩写和透明色。色阶、悬浮色、按下色与按钮文字自动计算。
  primary: '#2563EB',

  // 仅浅色模式下使用。background 页面、surface 容器、elevated 浮层。
  light: {
    //   background: '#F1F5FA',
    //   surface: '#FFFFFF',
    //   elevated: '#FFFFFF',
    //   text: '#172033',       // 正文颜色
    //   secondary: '#536179',  // 辅助文字
    //   border: '#D8E0EC',     // 边框颜色
    components: {
      //     dataTable: { headerBackground: '#EDF2F9', rowHover: '#EFF6FF', rowSelected: '#DBEAFE' },
      select: { selectedBackground: 'linear-gradient(100deg, #DBEAFE, #EFF6FF)' },
      // 实心主按钮默认跟随主色生成渐变。取消注释可固定背景，改成 '#2563EB' 即为纯色。
      // 只填 background 即可，悬停和按下会自动推导，也可分别指定。
      // button: {
      //   background: 'linear-gradient(110deg, #2563EB, #4338CA)',
      //   hoverBackground: 'linear-gradient(110deg, #1D4ED8, #3730A3)',
      //   pressedBackground: '#1E3A8A',
      // },
    },
  },

  // 深色模式独立配置，未填写的属性使用深色默认值，不会沿用浅色配置。
  // dark: {
  //   background: '#101521',
  //   text: '#EFF4FF',
  //   components: {
  //     dataTable: { headerBackground: '#303E55', rowHover: '#26364C', rowSelected: '#243C65' },
  //     select: { selectedBackground: '#243C65' }, // 纯色可替换默认渐变
  //   },
  // },

  // 两种模式共用的控件设置，半径为 0–18 的整数。留空时自动跟随全局圆角。
  // components: {
  //   button: { radius: 8 },
  //   input: { radius: 6, focusBorder: '#2563EB' },
  //   select: { radius: 6 },
  // },
})
