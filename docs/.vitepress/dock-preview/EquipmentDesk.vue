<script setup lang="ts">
import { DockLayout, group, split, workspace } from '@/components/DockLayout'
import DeviceInfo from '@/views/dock-lab/panels/DeviceInfo.vue'
import DeviceTree from '@/views/dock-lab/panels/DeviceTree.vue'
import HistoryTrend from '@/views/dock-lab/panels/HistoryTrend.vue'
import LiveTrend from '@/views/dock-lab/panels/LiveTrend.vue'

import type { DockPanel } from '@/components/DockLayout'

const panels: DockPanel[] = [
  { id: 'tree', title: '设备树', component: DeviceTree, minWidth: 190 },
  { id: 'trend', title: '实时曲线', component: LiveTrend, minWidth: 280 },
  { id: 'history', title: '历史趋势', component: HistoryTrend },
  { id: 'info', title: '设备属性', component: DeviceInfo },
]
const initial = workspace(split(group('tree'), group('trend', 'history'), 'x', 0.3))
</script>

<template>
  <DockLayout
    context-menu
    style="height: 100vh"
    :panels="panels"
    :initial-layout="initial"
    center-id="trend"
    storage-key="equipment-desk"
  />
</template>
