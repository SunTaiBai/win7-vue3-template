import { makeButton } from './button'
import { makeCommon } from './common'
import { makeDataTable } from './data-table'
import { makeInput } from './input'
import { makeMenu } from './menu'
import { makeModal } from './modal'
import { makeSelect } from './select'

import type { ThemeTokens } from '../../types'
import type { GlobalThemeOverrides } from 'naive-ui'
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
