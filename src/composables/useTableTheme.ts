import { computed } from 'vue'

import { useTheme } from './useTheme'

import type { DataTableRowKey } from 'naive-ui'
import type { HTMLAttributes, Ref } from 'vue'

/** 将返回值绑定到 NDataTable 的 row-props，选中行优先于悬浮和斑马纹。 */
export function useTableTheme(checked: Readonly<Ref<readonly DataTableRowKey[]>>) {
  const { tokens } = useTheme()
  const selected = computed(() => new Set(checked.value))

  return function rowProps(row: { key: DataTableRowKey }): HTMLAttributes {
    if (!selected.value.has(row.key)) {
      return {}
    }
    const color = tokens.value.components.rowSelected
    // Naive UI 2.42.0 未提供选中行底色变量。升级时复查普通表格、弹窗和浮层。
    return {
      style: {
        '--n-merged-td-color': color,
        '--n-merged-td-color-striped': color,
        '--n-merged-td-color-hover': color,
        '--n-merged-td-color-sorting': color,
      },
    }
  }
}
