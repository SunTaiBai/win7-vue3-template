<script setup lang="ts">
import { h, ref } from 'vue'

import { NDataTable, NInput, NSelect } from 'naive-ui'

import { useTableTheme } from '@/composables/useTableTheme'

import type { DemoRow } from './types'
import type { DataTableColumns, DataTableRowKey } from 'naive-ui'
const rows: DemoRow[] = [
  { key: 1, name: '用户管理', kind: '功能', active: true },
  { key: 2, name: '角色管理', kind: '功能', active: false },
  { key: 3, name: '系统设置', kind: '配置', active: true },
]
const options = Array.from({ length: 30 }, (_, i) => ({
  label: rows[i]?.name ?? `示例选项 ${i + 1}`,
  value: i,
  disabled: i === 1,
}))
const checked = ref<DataTableRowKey[]>([1])
const rowProps = useTableTheme(checked)
const value = ref<number | null>(null)
const text = ref('')
const columns: DataTableColumns<DemoRow> = [
  { type: 'selection' },
  { title: '名称', key: 'name' },
  { title: '类型', key: 'kind' },
  {
    title: '状态',
    key: 'active',
    render: (r) =>
      h(
        'span',
        {
          class: r.active
            ? 'text-success bg-success/10 rounded-control px-2 py-1'
            : 'text-secondary bg-hover rounded-control px-2 py-1',
        },
        r.active ? '启用' : '禁用',
      ),
  },
]
</script>
<template>
  <div class="grid min-w-0 grid-cols-1 gap-4">
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1.4fr_1fr]">
      <NInput
        v-model:value="text"
        placeholder="请输入内容"
      />
      <NSelect
        v-model:value="value"
        :menu-props="{ class: 'theme-options' }"
        :options="options"
        placeholder="请选择"
      />
      <NInput
        disabled
        placeholder="禁用输入"
      />
    </div>
    <NDataTable
      v-model:checked-row-keys="checked"
      striped
      :columns="columns"
      :data="rows"
      :row-props="rowProps"
    />
  </div>
</template>
