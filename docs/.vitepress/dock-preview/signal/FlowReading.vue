<script setup lang="ts">
import { useDockPanel } from '@/components/DockLayout'

import type { Reading } from './reading'

const { channel, selection, size } = useDockPanel<Reading>()
</script>

<template>
  <div class="reading">
    <small>{{ channel }} 组 · {{ Math.round(size.width) }} × {{ Math.round(size.height) }}</small>
    <strong v-if="selection">{{ selection.device }} · {{ selection.flow }} m³/h</strong>
    <span v-else>等待同组设备</span>
  </div>
</template>

<style scoped>
.reading {
  display: grid;
  height: 100%;
  align-content: center;
  justify-items: center;
  gap: 10px;
  color: var(--dk-muted);
}
strong {
  font-size: 18px;
  color: var(--dk-blue);
}
</style>
