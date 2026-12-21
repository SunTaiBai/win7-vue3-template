/**
 * @file 蓝色皮肤及局部样式覆盖示例。
 * @author SGJ
 */
import { defineTheme } from '../../core/theme/define'

/**
 * 蓝色皮肤。默认只需名称和主色，其他样式继承 common.ts。
 * name 是面板显示名。存储使用 index.ts 中的注册键，修改名称不会丢失偏好。
 * primary 填六位 HEX。自定义主色会替代它，已固定的组件背景保持不变。
 *
 * 只在蓝色皮肤需要不同外观时启用下列示例。相同层级的同名键只写一次。
 * 未填写的属性仍会继承公共设置。例如只改选中背景，高亮背景仍取公共设置。
 */
export default defineTheme({
  name: '蓝色',
  primary: '#2563EB',

  // 两种模式都生效。即使 common.ts 单独设置了深色按钮圆角，这里的圆角也会优先。
  // components: { button: { radius: 8 } },

  // 仅蓝色浅色模式生效。需要所有皮肤都使用该渐变时，请在 common.ts 中配置。
  // light: {
  //   components: {
  //     select: { selectedBackground: 'linear-gradient(100deg, #DBEAFE, #EFF6FF)' },
  //     button: { primary: { background: 'linear-gradient(180deg, #2563EB, #0D2352)' } },
  //   },
  // },

  // 仅蓝色深色模式生效。更多组件字段及渐变方向见 common.ts。
  // dark: {
  //   background: '#101521',
  //   components: { select: { selectedBackground: '#243C65' } },
  // },
})
