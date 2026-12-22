<script setup lang="ts">
import { DockLayout, group, workspace } from '@/components/DockLayout'
import DeviceInfo from '@/views/dock-lab/panels/DeviceInfo.vue'
import DeviceTree from '@/views/dock-lab/panels/DeviceTree.vue'
import LiveTrend from '@/views/dock-lab/panels/LiveTrend.vue'

import type { DockPanel } from '@/components/DockLayout'

const panels: DockPanel[] = [
  { id: 'trend', title: '实时曲线', component: LiveTrend },
  { id: 'tree', title: '设备树', component: DeviceTree },
  { id: 'info', title: '设备属性', component: DeviceInfo },
]
const initial = workspace(group('trend'))
initial.windows.push(
  { id: 'devices', tree: group('tree'), x: 34, y: 26, w: 322, h: 280 },
  { id: 'properties', tree: group('info'), x: 410, y: 92, w: 398, h: 290 },
)
</script>

<template>
  <DockLayout
    context-menu
    style="height: 100vh"
    :panels="panels"
    :initial-layout="initial"
    storage-key="drag-float-group"
  />
</template>
