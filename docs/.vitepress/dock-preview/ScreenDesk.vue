<script setup lang="ts">
import { computed, ref } from 'vue'

import { DockLayout, group, split, workspace } from '@/components/DockLayout'
import DeviceInfo from '@/views/dock-lab/panels/DeviceInfo.vue'
import DeviceTree from '@/views/dock-lab/panels/DeviceTree.vue'
import LiveTrend from '@/views/dock-lab/panels/LiveTrend.vue'

import type { DockApi, DockPanel } from '@/components/DockLayout'

const desk = ref<DockApi>()
const panels: DockPanel[] = [
  { id: 'trend', title: '实时曲线', component: LiveTrend },
  { id: 'tree', title: '设备树', component: DeviceTree },
  { id: 'info', title: '设备属性', component: DeviceInfo },
]
const initial = workspace(group('trend'), [
  {
    id: 'monitor',
    title: '设备副屏',
    width: 960,
    height: 600,
    root: split(group('tree'), group('info'), 'x', 0.36),
  },
])
const screen = computed(() => desk.value?.getWindows().find((w) => w.id === 'monitor'))
function openTrendWindow() {
  const id = desk.value?.openWindow()
  if (id) desk.value?.openInWindow('trend', id)
}
</script>

<template>
  <DockLayout
    ref="desk"
    style="height: 100vh"
    :panels="panels"
    :initial-layout="initial"
    :storage="false"
  >
    <template #tools>
      <button
        :disabled="!screen"
        @click="desk?.openWindow('monitor')"
      >
        {{ screen?.open ? '定位设备副屏' : '打开设备副屏' }}
      </button>
      <button @click="openTrendWindow">新建副屏并放入曲线</button>
      <button
        :disabled="!screen"
        @click="desk?.recallWindow('monitor')"
      >
        收回设备副屏
      </button>
      <button @click="desk?.resetLayout()">重置示例</button>
    </template>
    <template #empty="{ windowId, locked }">
      <button
        type="button"
        class="open-curve"
        :disabled="locked"
        @click="desk?.openInWindow('trend', windowId)"
      >
        {{ windowId ? '在副屏打开曲线' : '在主屏打开曲线' }}
      </button>
    </template>
  </DockLayout>
</template>

<style scoped>
.open-curve {
  padding: 7px 14px;
  border-radius: 6px;
  background: var(--dk-paper);
  border: 1px solid var(--dk-blue);
  color: var(--dk-blue);
  cursor: pointer;
}
.open-curve:hover {
  background: var(--dk-soft);
}
.open-curve:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
