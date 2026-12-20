import { defaultPreferences, defineThemeConfig } from '../theme/define'
import { presets } from '../theme/presets'

/**
 * 项目主题入口。改默认外观只需调整下方配置，无需修改计算逻辑或页面。
 *
 * 改某套皮肤的颜色请去 src/theme/presets/同名文件.ts。
 * 只想试效果可在首页操作。检查交付默认值时使用新隐私窗口，或点击“恢复默认”。
 * 颜色使用 #RRGGBB，尺寸使用数字，单位统一为 px。
 */
const themeConfig = defineThemeConfig({
  // 默认皮肤。可选值由 src/theme/presets/index.ts 的注册键自动推导。
  // 填 blue、green、purple、orange 等键名，不能填写中文名称或色值。
  preset: 'blue',

  // 初始模式。system 跟随系统，light 固定浅色，dark 固定深色。
  // 用户仍可随时通过面板切换，不受这里的默认模式限制。
  mode: 'system',

  // 通用控件圆角。0 为直角，最大 18。只改某种控件请用 components。
  radius: 6,
  // 基础字号，整数 12–20。影响页面正文及 Naive UI 中号控件。
  fontSize: 14,

  // 默认密度。compact 紧凑、medium 标准、loose 宽松。
  density: 'medium',
  // 三档实际高度。影响按钮、输入、下拉选项及表格间距。
  // 每项为不小于 20 的整数。大字号请给上下留出足够空间。
  heights: { compact: 30, medium: 36, loose: 44 },

  // 是否记住用户的选择。true 保存到当前站点的 jsj:theme。
  // false 仅在当前页面生效，刷新恢复项目默认，原保存记录保留。
  persist: true,

  // 以下三项可选。只填需要修改的字段，其余自动生成。
  // 全局设置 → 具体皮肤 → 用户显式设置，后者覆盖前者。
  // 每层中 light.components 或 dark.components 优先于共用 components。
  // 示例：去掉对应行开头的 // 即可启用，字段提示可在编辑器中查看。
  // light: { background: '#F5F7FA', text: '#172033' },
  // dark: { background: '#101521', text: '#EFF4FF' },
  // components: { button: { radius: 8 }, input: { radius: 4 } },
})

export default themeConfig

// 兼容原有 defaults 导入。运行时偏好由上方配置自动生成。
export const defaults = defaultPreferences(themeConfig, presets)
