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

/**
 * 深色主题中，Naive UI 对部分边框使用透明色。仅补齐未指定的值，
 * 保留用户单独设置的边框（包括 none 和透明色）及原生交互、校验状态。
 * 复选框、单选框、颜色选择和上传等已从 common.borderColor 取色。
 */
function inheritFormBorders(theme: GlobalThemeOverrides, color: string) {
  const border = `1px solid ${color}`
  // 数字、日期、时间、验证码等复合控件会自动继承 Input。
  const input = (theme.Input ??= {})
  input.border ??= border
  input.borderDisabled ??= border
  input.groupLabelBorder ??= border

  // 选择框没有独立的全局主题入口，分别写入宿主，避免改动一个影响另一个。
  for (const name of ['Select', 'Cascader', 'TreeSelect'] as const) {
    const component = (theme[name] ??= {})
    const peers = (component.peers ??= {})
    const selection = (peers.InternalSelection ??= {})
    selection.border ??= border
  }
  for (const name of ['Transfer', 'LegacyTransfer'] as const) {
    const transfer = (theme[name] ??= {})
    transfer.borderColor ??= color
  }
  const slider = (theme.Slider ??= {})
  slider.dotBorder ??= `2px solid ${color}`
}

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
  if (t.dark) inheritFormBorders(overrides, overrides.common.borderColor ?? t.colors.default)
  // 保留 CSS 识别实心按钮的标记。自定义聚焦色由 button.css 读取。
  for (const key of Object.keys(overrides.Button)) {
    if (/^colorFocus(Primary|Info|Success|Warning|Error)?$/.test(key)) {
      Object.assign(overrides.Button, { [key]: 'var(--button-solid-color)' })
    }
  }
  return overrides
}
