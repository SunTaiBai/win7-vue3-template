<!--
  设备列表及检修记录的筛选与表格展示。
  @author SGJ
-->
<script setup lang="ts">
import { computed, h, ref } from 'vue'

import { type DataTableColumns, NCard, NDataTable, NInput, NTag } from 'naive-ui'

import { devices } from './devices'
/** 由路由传入的列表筛选模式。 */
const props = defineProps<{
  /** 开启后仅列出有检修任务的设备。 */
  maintenance?: boolean
}>()
/** 跨编号、名称、区域和任务的搜索词。 */
const keyword = ref('')
/** 同时满足检修模式及关键词条件的设备。 */
const rows = computed(() =>
  devices.filter(
    (d) =>
      (!props.maintenance || d.task) &&
      [d.code, d.name, d.area, d.task]
        .join(' ')
        .toLowerCase()
        .includes(keyword.value.trim().toLowerCase()),
  ),
)

/** 根据路由模式切换状态列和检修任务列。 */
const columns = computed<DataTableColumns<(typeof devices)[number]>>(() => [
  { key: 'code', title: '编号' },
  { key: 'name', title: '设备名称' },
  { key: 'area', title: '所在区域' },
  props.maintenance
    ? { key: 'task', title: '检修任务' }
    : {
        key: 'status',
        title: '状态',
        /** 用标签区分正在检修和正常运行的设备。 */
        render: (d) =>
          h(NTag, { type: d.task ? 'warning' : 'success', size: 'small', bordered: false }, () =>
            d.task ? '检修中' : '正常运行',
          ),
      },
  { key: 'time', title: '更新时间' },
])
</script>
<template>
  <section class="demo-page">
    <header>
      <h1>{{ maintenance ? '检修记录' : '设备列表' }}</h1>
      <NInput
        v-model:value="keyword"
        style="width: min(100%, 260px)"
        clearable
        placeholder="搜索编号、设备或区域"
        :input-props="{ 'aria-label': '搜索设备' }"
      />
    </header>
    <NCard :content-style="{ padding: 0 }">
      <NDataTable
        :columns="columns"
        :data="rows"
        :scroll-x="640"
        :bordered="false"
      >
        <template #empty>未找到匹配设备</template>
      </NDataTable>
    </NCard>
  </section>
</template>
