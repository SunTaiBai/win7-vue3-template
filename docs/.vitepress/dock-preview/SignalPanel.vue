<script setup lang="ts">
import { useDockPanel } from '@/components/DockLayout'

defineProps<{ picker?: boolean }>()
const { tab, selection, publish, size } = useDockPanel()
const flow = { '水泵 01': 172.4, '水泵 02': 138.6 }
</script>

<template>
  <div class="signal">
    <small>
      联动组 {{ tab.channel ?? 'A' }} · {{ Math.round(size.width) }} × {{ Math.round(size.height) }}
    </small>
    <template v-if="picker">
      <button
        v-for="(rate, name) in flow"
        :key="name"
        type="button"
        @click="publish(name + ' · ' + rate + ' m³/h')"
      >
        {{ name }}
      </button>
    </template>
    <strong v-else>{{ selection ?? '等待同组设备' }}</strong>
  </div>
</template>

<style scoped>
.signal {
  display: grid;
  align-content: center;
  justify-items: center;
  height: 100%;
  gap: 12px;
}
button {
  color: rgb(var(--color-accent));
  border: 1px solid currentColor;
  border-radius: 6px;
  padding: 6px 24px;
}
</style>
