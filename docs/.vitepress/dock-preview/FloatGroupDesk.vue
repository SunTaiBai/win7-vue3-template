<script setup lang="ts">
import { DockLayout, group, workspace } from '@/components/DockLayout'

import type { DockPanel } from '@/components/DockLayout'

const monitor = () => import('@/views/dock-lab/MonitorPanel.vue')
const panels: DockPanel[] = [
  { id: 'trend', title: '实时曲线', component: monitor },
  { id: 'tree', title: '设备树', component: monitor },
  { id: 'info', title: '设备属性', component: monitor },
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
    style="height: 100dvh"
    :panels="panels"
    :initial-layout="initial"
    storage-key="drag-float-group"
  />
</template>
