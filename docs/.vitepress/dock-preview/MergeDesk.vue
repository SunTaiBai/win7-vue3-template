<script setup lang="ts">
import { ref } from 'vue'

import { DockLayout, group, split, workspace } from '@/components/DockLayout'

import type { DockPanel } from '@/components/DockLayout'

const desk = ref<InstanceType<typeof DockLayout>>()
const monitor = () => import('@/views/dock-lab/MonitorPanel.vue')
const panels: DockPanel[] = [
  { id: 'info', title: '设备属性', component: monitor },
  { id: 'live', title: '实时数据', component: monitor },
]
const initial = workspace(split(group('info'), group('live'), 'x'))
</script>

<template>
  <DockLayout
    ref="desk"
    context-menu
    style="height: 100dvh"
    :panels="panels"
    :initial-layout="initial"
    storage-key="drag-merge"
  >
    <template #tools>
      <button
        type="button"
        @click="desk?.merge('live', 'info')"
      >
        合并为标签
      </button>
    </template>
  </DockLayout>
</template>
