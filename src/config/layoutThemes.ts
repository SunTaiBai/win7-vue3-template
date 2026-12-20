import type { PreferenceOverrides } from '@/core/theme/preferences'
import type { LayoutMode } from '@/layouts/types'

// 仅列出的布局使用独立主题偏好。删除对应项即可让该布局跟随全局主题。
// 可设置的默认值与主题面板一致，已保存的个人偏好优先。
export const layoutThemes: Partial<Record<LayoutMode, PreferenceOverrides>> = {
  industrial: { preset: 'industrial', mode: 'dark' },
}
