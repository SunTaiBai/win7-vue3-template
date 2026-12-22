<script setup lang="ts">
import { ref } from 'vue'

import { DockLayout, group, split, workspace } from '@/components/DockLayout'
import AlarmList from '@/views/dock-lab/panels/AlarmList.vue'
import DeviceInfo from '@/views/dock-lab/panels/DeviceInfo.vue'
import HistoryTrend from '@/views/dock-lab/panels/HistoryTrend.vue'
import LiveData from '@/views/dock-lab/panels/LiveData.vue'
import LiveTrend from '@/views/dock-lab/panels/LiveTrend.vue'

import type { DockApi, DockPanel } from '@/components/DockLayout'

const dock = ref<DockApi>()
const panels: DockPanel[] = [
  { id: 'trend', title: '实时曲线', component: LiveTrend },
  { id: 'info', title: '设备属性', component: DeviceInfo },
  { id: 'alarm', title: '报警记录', component: AlarmList },
  { id: 'live', title: '实时数据', component: LiveData },
  { id: 'history', title: '历史趋势', component: HistoryTrend, defaultMode: 'float' },
]
const initial = workspace(
  split(
    split(group('trend'), group('info'), 'x', 0.56),
    split(group('alarm'), group('live'), 'x', 0.56),
    'y',
  ),
)
function mergeHistory() {
  const desk = dock.value
  if (!desk) return
  const target = desk.open('trend')
  const history = desk.open('history')
  if (target && history) desk.merge(history, target)
}
</script>

<template>
  <DockLayout
    ref="dock"
    context-menu
    style="height: 100vh"
    :panels="panels"
    :initial-layout="initial"
    storage-key="monitor-desk"
    auto-save
  >
    <template #tools>
      <button
        type="button"
        @click="dock?.open('history')"
      >
        打开历史
      </button>
      <button
        type="button"
        @click="mergeHistory"
      >
        合并到曲线
      </button>
    </template>
  </DockLayout>
</template>
