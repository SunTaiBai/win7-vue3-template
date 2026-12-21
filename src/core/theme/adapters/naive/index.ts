/**
 * @file 汇总 Naive UI 组件样式并应用用户变量。
 * @author SGJ
 */
import { applyEdits } from '../../edits'
import { makeButton } from './button'
import { makeCommon } from './common'
import { makeDataTable } from './data-table'
import { makeInput } from './input'
import { makeMenu } from './menu'
import { makeModal } from './modal'
import { makeSelect } from './select'

import type { ThemeTokens } from '../../types'
import type { GlobalThemeOverrides } from 'naive-ui'

/** 将主题令牌映射为 Naive UI 的全局主题覆盖配置。 */
export function createNaiveTheme(t: ThemeTokens): GlobalThemeOverrides {
  const overrides = {
    common: makeCommon(t),
    Button: makeButton(t),
    Input: makeInput(t),
    Select: makeSelect(t),
    DataTable: makeDataTable(t),
    Modal: makeModal(t),
    Menu: makeMenu(t),
  }
  applyEdits(overrides, t.edits, false)
  // 保留 CSS 识别实心按钮的标记。自定义聚焦色由 button.css 读取。
  for (const key of Object.keys(overrides.Button)) {
    if (/^colorFocus(Primary|Info|Success|Warning|Error)?$/.test(key)) {
      Object.assign(overrides.Button, { [key]: 'var(--button-solid-color)' })
    }
  }
  return overrides
}
