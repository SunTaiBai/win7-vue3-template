<script setup lang="ts">
import { ref } from 'vue'

import { DockLayout, group, workspace } from '@/components/DockLayout'
import DeviceInfo from '@/views/dock-lab/panels/DeviceInfo.vue'
import LiveData from '@/views/dock-lab/panels/LiveData.vue'

import type { DockApi, DockPanel } from '@/components/DockLayout'

const desk = ref<DockApi>()
const panels: DockPanel[] = [
  { id: 'info', title: '设备属性', component: DeviceInfo },
  { id: 'live', title: '实时数据', component: LiveData },
]
const initial = workspace(group('info', 'live'))
</script>

<template>
  <DockLayout
    ref="desk"
    context-menu
    style="height: 100vh"
    :panels="panels"
    :initial-layout="initial"
    storage-key="drag-split"
  >
    <template #tools>
      <button
        type="button"
        @click="desk?.dock('live', 'bottom', 'info')"
      >
        上下分屏
      </button>
    </template>
  </DockLayout>
</template>
