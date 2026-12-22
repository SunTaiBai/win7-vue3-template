/**
 * @file 所有皮肤共享的组件和明暗模式样式。
 * @author SGJ
 */
import { defineCommonTheme } from '../../core/theme/define'

/**
 * 所有皮肤的公共样式。这个文件自动生效，无需加入 index.ts 的皮肤列表。
 *
 * 两种模式都要改，写在 components。只改浅色或深色，分别写在 light 或 dark。
 * 只想改某个皮肤，去对应皮肤文件写同名字段。未填写的字段继续继承这里的设置。
 * 同一字段依次读取公共通用、公共当前模式、皮肤通用、皮肤当前模式，后者优先。
 * 每个对象内同名键只写一次。启用示例时，按需取消具体字段或整段对象的注释。
 *
 * 纯色用六位 #RRGGBB。按钮和下拉选项背景还支持至少两个色标的线性渐变。
 * 0deg 向上，90deg 向右，180deg 向下，270deg 向左。固定色不会随主色改变。
 * 删除固定配置即可恢复自动配色。浅色背景请优先放在 light 下，避免深色模式文字难以辨认。
 */
export default defineCommonTheme({
  components: {
    // 组件圆角填 0–18 的整数，单位 px。省略后跟随 theme.ts 和首页圆角滑块。
    button: {
      // 按 NButton 的 type 配置实心按钮。不传 type 时使用 default。
      // 只填 background 时自动生成悬停和按下背景。聚焦沿用常态背景。
      // 文字自动选择黑或白，同一渐变请尽量使用明度接近的颜色。
      // radius: 18,
      // default: { background: 'linear-gradient(110deg, #FFFFFF, #EDF2F9)' },
      // primary: { background: 'linear-gradient(110deg, #2563EB, #4338CA)' },
      // info: { background: 'linear-gradient(110deg, #0369A1, #075985)' },
      // success: {
      //   background: 'linear-gradient(110deg, #15803D, #166534)',
      //   hoverBackground: 'linear-gradient(110deg, #166534, #14532D)',
      //   pressedBackground: '#14532D',
      // },
      // warning: { background: '#A35305' },
      // error: { background: 'linear-gradient(110deg, #C62828, #991B1B)' },
      // tertiary: { background: '#EDF2F9' }, // 对应 type="tertiary"，不影响弱化属性 tertiary
    },
    // input: { radius: 6, focusBorder: '#2563EB' }, // 输入框圆角、聚焦边框色
    // select: { radius: 6 }, // 下拉框触发器圆角，选项背景见下方
  },

  // 以下是浅色模式的配置示例。省略颜色时由内置配色和当前主色推导。
  light: {
    // background: '#F1F5FA', // 页面背景，首屏也会使用
    // surface: '#FFFFFF',    // 卡片、输入框等容器
    // elevated: '#FFFFFF',   // 下拉菜单、浮层
    // text: '#172033',       // 正文
    // secondary: '#536179',  // 辅助文字
    // disabled: '#98A4B6',   // 禁用文字
    // border: '#D8E0EC',     // 边框
    // divider: '#E4EAF2',    // 分割线
    // hover: '#EDF2F9',      // 通用悬停背景
    // selected: '#DBEAFE',   // 通用选中背景
    // success: '#15803D',    // 成功
    // warning: '#A35305',    // 警告
    // error: '#C62828',      // 错误
    // info: '#1961BC',       // 信息
    components: {
      // select: {
      //   selectedBackground: 'linear-gradient(180deg, #DBEAFE, #CCCCCC)', // 已选项
      //   pendingBackground: 'linear-gradient(180deg, #EFF6FF, #DBEAFE)', // 鼠标或键盘高亮
      // },
      // dataTable: {
      //   headerBackground: '#EDF2F9', // 表头，文字颜色自动计算
      //   rowStriped: '#F8FAFC',       // 斑马纹
      //   rowHover: '#EFF6FF',         // 悬停行
      //   rowSelected: '#DBEAFE',      // 选中行，优先于悬停
      // },
      // modal: { background: '#FFFFFF' }, // 弹窗背景
      // menu: { activeBackground: '#DBEAFE' }, // 当前菜单项背景
    },
  },

  // 深色模式支持与 light 相同的字段，独立配置，不继承 light。
  dark: {
    // background: '#101521',
    // text: '#EFF4FF',
    components: {
      // select: {
      //   selectedBackground: 'linear-gradient(180deg, #243C65, #1E3254)',
      //   pendingBackground: '#303E55',
      // },
      // dataTable: { headerBackground: '#303E55', rowHover: '#26364C', rowSelected: '#243C65' },
    },
  },
})
