<script setup lang="ts">
import { DockLayout, group, split, workspace } from '@/components/DockLayout'

import type { DockPanel } from '@/components/DockLayout'

const monitor = () => import('@/views/dock-lab/MonitorPanel.vue')
const panels: DockPanel[] = [
  { id: 'tree', title: '设备树', component: monitor, minWidth: 190 },
  { id: 'trend', title: '实时曲线', component: monitor, minWidth: 280 },
  { id: 'history', title: '历史趋势', component: monitor },
  { id: 'info', title: '设备属性', component: monitor },
]
const initial = workspace(split(group('tree'), group('trend', 'history'), 'x', 0.3))
</script>

<template>
  <DockLayout
    context-menu
    style="height: 100dvh"
    :panels="panels"
    :initial-layout="initial"
    center-id="trend"
    storage-key="equipment-desk"
  />
</template>
