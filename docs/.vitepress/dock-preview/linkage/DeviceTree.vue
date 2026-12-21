<script setup lang="ts">
import { onMounted } from 'vue'

import { useDockPanel } from '@/components/DockLayout'

import { devices } from './devices'

const props = defineProps<{ initialId?: string }>()
const { tab, selection, publish } = useDockPanel()
const areas = [...new Set(devices.map((d) => d.area))]

// 重新挂载时保留组内已有选择。
onMounted(() => {
  if (selection.value === undefined && props.initialId) publish(props.initialId)
})
</script>

<template>
  <div
    class="linked-device"
    :data-group="tab.channel ?? 'A'"
  >
    <header>
      <small>{{ tab.channel ?? 'A' }} 组</small>
      选择设备
    </header>
    <details
      v-for="area in areas"
      :key="area"
      open
    >
      <summary>{{ area }}</summary>
      <button
        v-for="device in devices.filter((d) => d.area === area)"
        :key="device.id"
        type="button"
        :aria-pressed="selection === device.id"
        @click="publish(device.id)"
      >
        {{ device.name }}
        <small>{{ device.id }}</small>
      </button>
    </details>
  </div>
</template>

<style scoped>
summary {
  cursor: pointer;
  line-height: 29px;
  color: rgb(var(--color-secondary));
}
button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  line-height: 31px;
  padding: 0 10px 0 20px;
  border-radius: 5px;
}
button:hover {
  background: rgb(var(--color-hover));
}
button[aria-pressed='true'] {
  background: rgb(var(--color-selected));
  box-shadow: inset 3px 0 var(--group-color);
  font-weight: 600;
  color: var(--group-color);
}
[data-group='B'] button[aria-pressed='true'] {
  background: rgb(13 148 136 / 0.12);
}
</style>
