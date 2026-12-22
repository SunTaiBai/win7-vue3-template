<script setup lang="ts">
import { useDockPanel } from '@/components/DockLayout'

import type { Reading } from './reading'

const { channel, publish, selection } = useDockPanel<Reading>()
const pumps: Reading[] = [
  { device: '水泵 01', flow: 172.4 },
  { device: '水泵 02', flow: 138.6 },
]
</script>

<template>
  <div class="pumps">
    <small>{{ channel }} 组 · 选择设备</small>
    <button
      v-for="pump in pumps"
      :key="pump.device"
      type="button"
      :aria-pressed="selection?.device === pump.device"
      @click="publish(pump)"
    >
      {{ pump.device }}
    </button>
  </div>
</template>

<style scoped>
.pumps {
  display: grid;
  align-content: center;
  justify-items: center;
  height: 100%;
  gap: 12px;
}
button {
  color: var(--dk-blue);
  border: 1px solid var(--dk-line);
  border-radius: 6px;
  padding: 7px 32px;
}
button:hover,
button[aria-pressed='true'] {
  background: var(--dk-soft);
  border-color: currentColor;
}
</style>
