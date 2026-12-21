/**
 * @file 布局模式与独立主题默认偏好的映射。
 * @author SGJ
 */
import type { PreferenceOverrides } from '@/core/theme/preferences'
import type { LayoutMode } from '@/layouts/types'

// 仅列出的布局使用独立主题偏好。删除对应项即可让该布局跟随全局主题。
// 可设置的默认值与主题面板一致，已保存的个人偏好优先。
export const layoutThemes: Partial<Record<LayoutMode, PreferenceOverrides>> = {
  /** 首次进入工业布局使用深色工业蓝，后续优先读取该布局的个人偏好。 */
  industrial: { preset: 'industrial', mode: 'dark' },
}
