<script setup lang="ts">
import { ref } from 'vue'

import { DockLayout, group, split, workspace } from '@/components/DockLayout'

import DeviceTree from './DeviceTree.vue'
import DeviceView from './DeviceView.vue'

import type { DockPanel } from '@/components/DockLayout'

const desk = ref<InstanceType<typeof DockLayout>>()
const panels: DockPanel[] = [
  { id: 'tree', title: '设备树', component: DeviceTree, multiple: true, minWidth: 205 },
  { id: 'trend', title: '实时曲线', component: DeviceView },
  { id: 'info', title: '设备属性', component: DeviceView },
  { id: 'history', title: '历史趋势', component: DeviceView },
]

const tree1 = group({
  id: 'tree-1',
  type: 'tree',
  title: '设备树 1',
  channel: 'A',
  params: { initialId: 'P-01' },
})
const tree2 = group({
  id: 'tree-2',
  type: 'tree',
  title: '设备树 2',
  channel: 'B',
  params: { initialId: 'F-02' },
})
const trend = group({ id: 'trend', type: 'trend', channel: 'A' })
const info = group({ id: 'info', type: 'info', channel: 'A' })
const history = group({ id: 'history', type: 'history', channel: 'B' })
const top = split(tree1, split(trend, info, 'x', 0.56), 'x', 0.28)
const bottom = split(tree2, history, 'x', 0.28)
const initial = workspace(split(top, bottom, 'y'))
</script>

<template>
  <DockLayout
    ref="desk"
    context-menu
    :max-windows="2"
    style="height: 100dvh"
    :panels="panels"
    :initial-layout="initial"
    storage-key="linked-devices"
  >
    <template #tools>
      <button
        type="button"
        @click="desk?.popout('tree-1')"
      >
        弹出设备树 1
      </button>
      <button
        type="button"
        @click="desk?.popout('trend')"
      >
        弹出实时曲线
      </button>
    </template>
  </DockLayout>
</template>

<style>
.linked-device {
  --group-color: rgb(var(--color-accent));
  padding: 12px 14px;
}
.linked-device[data-group='B'] {
  --group-color: #0f766e;
}
.dark .linked-device[data-group='B'] {
  --group-color: #5eead4;
}
.linked-device header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
  font-weight: 600;
}
.linked-device header small {
  color: var(--group-color);
  padding: 2px 7px;
  border: 1px solid currentColor;
  border-radius: 5px;
}
</style>
