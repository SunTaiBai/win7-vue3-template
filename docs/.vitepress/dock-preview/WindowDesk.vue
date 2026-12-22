<script setup lang="ts">
import { ref } from 'vue'

import { DockLayout, group, split, workspace } from '@/components/DockLayout'

import type { DockPanel } from '@/components/DockLayout'

const desk = ref<InstanceType<typeof DockLayout>>()
const monitor = () => import('@/views/dock-lab/MonitorPanel.vue')
const panels: DockPanel[] = [
  { id: 'tree', title: '设备树', component: monitor, instanceMode: 'window' },
  { id: 'trend', title: '实时曲线', component: monitor },
  { id: 'info', title: '设备属性', component: monitor },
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
    style="height: 100dvh"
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
