<script setup lang="ts">
import { computed } from 'vue'

import { useDockPanel } from '@/components/DockLayout'

import { useDevice } from '../devices'
import { curve } from '../shared/curve'

const device = useDevice()
const { size } = useDockPanel()
const metrics = computed(() => [
  { name: '流量', value: (156.8 + device.value.offset * 2.6).toFixed(1), unit: 'm³/h' },
  { name: '压力', value: (0.86 + device.value.offset * 0.03).toFixed(2), unit: 'MPa' },
  { name: '电机电流', value: (72.4 + device.value.offset * 1.5).toFixed(1), unit: 'A' },
])
</script>

<template>
  <div class="lab-metrics">
    <div
      v-for="(m, i) in metrics"
      :key="m.name"
      :class="{ teal: i === 1 }"
    >
      <b>{{ m.name }}</b>
      <strong>{{ m.value }}</strong>
      {{ m.unit }}
      <svg
        v-if="size.width > 300"
        viewBox="0 15 100 75"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          :d="curve(device.offset, i, 58) + ' L100 90 L0 90Z'"
          fill="currentColor"
          opacity=".09"
        />
        <path
          :d="curve(device.offset, i, 58)"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          vector-effect="non-scaling-stroke"
        />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.lab-metrics {
  padding: 12px;
  --tone: var(--dk-blue);
}
.teal {
  --tone: #00aa9b;
  color: var(--tone);
}
.lab-metrics > div {
  display: flex;
  align-items: center;
}
.lab-metrics strong {
  margin-right: 8px;
}
.lab-metrics {
  display: grid;
  grid-template-rows: repeat(3, minmax(58px, 1fr));
  height: 100%;
  gap: 10px;
}
.lab-metrics > div {
  border: 1px solid var(--dk-line);
  padding: 6px 10px;
  border-radius: var(--dk-radius);
  color: var(--dk-ink);
}
.lab-metrics b {
  min-width: 4em;
}
.lab-metrics strong {
  font-size: 1.25em;
  font-size: clamp(1.25em, 2.1vw, 2.1em);
  color: var(--tone);
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}
.lab-metrics svg {
  width: 34%;
  height: 85%;
  min-width: 40px;
  margin-left: auto;
  flex-shrink: 1;
  border-left: 1px solid var(--dk-line);
  padding-left: 9px;
  color: var(--tone);
}
</style>
