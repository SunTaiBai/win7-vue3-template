/**
 * @file 应用挂载前恢复首屏主题，减少明暗闪烁。
 * @author SGJ
 */
import { presets } from '../../config/themes'
import common from '../../config/themes/common'
import { applyTheme } from './apply'
import { effectiveEdits, projectEdits } from './edits'
import { isDark } from './preferences'
import { restore } from './storage'
import { schemeFor } from './tokens/scheme'

// 此入口由构建工具放入 head。即使脚本尚未加载完，也要显示所选皮肤的底色。
const preferences = restore()
/** 首屏实际采用的明暗状态。 */
const dark = isDark(preferences.mode, matchMedia('(prefers-color-scheme: dark)').matches)
/** 首屏绘制所需的基础色板。 */
const scheme = schemeFor(
  dark,
  common,
  presets[preferences.preset],
  projectEdits(effectiveEdits(dark ? 'dark' : 'light', preferences.edits)),
)
applyTheme(document.documentElement, {
  'color-scheme': dark ? 'dark' : 'light',
  'background-color': scheme.background,
})
