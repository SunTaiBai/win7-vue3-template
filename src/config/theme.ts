/**
 * @file 项目初始主题、控件高度与持久化配置。
 * @author SGJ
 */
import { defaultPreferences, defineThemeConfig } from '../core/theme/define'
import { presets } from './themes'

/**
 * 这里只管理初始偏好、各档控件高度和偏好保存方式。
 *
 * 所有皮肤的公共样式写在 themes/common.ts，单套皮肤的差异写在 themes/皮肤名.ts。
 * 例如 radius 是通用圆角，若只想固定按钮圆角，请改 common.ts 的 components.button.radius。
 * 只想试效果可在首页操作。检查交付默认值时使用新隐私窗口，或点击“恢复默认”。
 * 颜色使用 #RRGGBB，尺寸使用数字，单位统一为 px。
 */
const themeConfig = defineThemeConfig({
  // 首页点“复制主题默认值”，替换下面两条标记之间的 6 行，保存后重新打包。
  // preset 填 src/config/themes/index.ts 注册的键名，如 blue、green、purple、orange。
  // mode 可选 system（跟随系统）、light（浅色）、dark（深色）。
  // primaryColor 为 null 时使用皮肤原色，填 '#RRGGBB' 可固定默认主色。
  // radius 为 0–18 的整数，fontSize 为 12–20 的整数，单位 px。
  // density 可选 compact（紧凑）、medium（标准）、loose（宽松）。
  // 主题默认值开始
  preset: 'blue',
  mode: 'system',
  primaryColor: null,
  radius: 6,
  fontSize: 14,
  density: 'medium',
  // 主题默认值结束

  // 三档实际高度。影响按钮、输入、下拉选项及表格间距。
  // 每项为不小于 20 的整数。大字号请给上下留出足够空间。
  heights: { compact: 30, medium: 36, loose: 44 },

  // 是否记住用户的选择。true 保存到当前站点的 jsj:theme。
  // false 仅在当前页面生效，刷新恢复项目默认，原保存记录保留。
  persist: true,
})

export default themeConfig

// 兼容原有 defaults 导入。运行时偏好由上方配置自动生成。
export const defaults = defaultPreferences(themeConfig, presets)
