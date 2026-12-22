<script setup lang="ts">
import { ref } from 'vue'

import { DockLayout, group, split, workspace } from '@/components/DockLayout'
import DeviceInfo from '@/views/dock-lab/panels/DeviceInfo.vue'
import DeviceTree from '@/views/dock-lab/panels/DeviceTree.vue'
import LiveTrend from '@/views/dock-lab/panels/LiveTrend.vue'

import type { DockApi, DockPanel } from '@/components/DockLayout'

const desk = ref<DockApi>()
const panels: DockPanel[] = [
  { id: 'tree', title: '设备树', component: DeviceTree, instanceMode: 'window' },
  { id: 'trend', title: '实时曲线', component: LiveTrend },
  { id: 'info', title: '设备属性', component: DeviceInfo },
]
const initial = workspace(
  split(group('tree'), split(group('trend'), group('info'), 'y'), 'x', 0.32),
)
</script>

<template>
  <DockLayout
    ref="desk"
    context-menu
    :max-windows="2"
    style="height: 100vh"
    :panels="panels"
    :initial-layout="initial"
    storage-key="drag-windows"
  >
    <template #tools>
      <button
        type="button"
        @click="desk?.popout('tree')"
      >
        弹出设备树
      </button>
      <button
        type="button"
        @click="desk?.popout('info')"
      >
        弹出设备属性
      </button>
    </template>
  </DockLayout>
</template>
