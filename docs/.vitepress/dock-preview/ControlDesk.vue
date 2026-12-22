<script setup lang="ts">
import { ref } from 'vue'

import { DockLayout, group, split, workspace } from '@/components/DockLayout'

import type { DockPanel } from '@/components/DockLayout'

const dock = ref<InstanceType<typeof DockLayout>>()
const monitor = () => import('@/views/dock-lab/MonitorPanel.vue')
const panels: DockPanel[] = [
  { id: 'trend', title: '实时曲线', component: monitor },
  { id: 'info', title: '设备属性', component: monitor },
  { id: 'alarm', title: '报警记录', component: monitor },
  { id: 'live', title: '实时数据', component: monitor },
  { id: 'history', title: '历史趋势', component: monitor, defaultMode: 'float' },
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
    style="height: 100dvh"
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
