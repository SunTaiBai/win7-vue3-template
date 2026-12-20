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
  return {
    common: makeCommon(t),
    Button: makeButton(t),
    Input: makeInput(t),
    Select: makeSelect(t),
    DataTable: makeDataTable(t),
    Modal: makeModal(t),
    Menu: makeMenu(t),
  }
}
