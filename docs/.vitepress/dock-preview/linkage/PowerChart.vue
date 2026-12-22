<script setup lang="ts">
import { computed } from 'vue'

import type { Device } from './devices'

const props = defineProps<{
  device: Device
  tick?: number
  label: string
  start: string
  end: string
}>()

const points = computed(() =>
  Array.from({ length: 61 }, (_, i) => {
    const phase = props.device.phase
    const t = (i + (props.tick ?? 0)) / 6 + phase
    const power = 0.62 + 0.16 * Math.sin(t) + 0.08 * Math.cos(2.8 * t + phase)
    return `${i * 5},${100 - power * 100}`
  }).join(' '),
)
</script>

<template>
  <div class="curve">
    <span>功率（0 – {{ device.rated }} kW）</span>
    <svg
      viewBox="0 0 300 100"
      preserveAspectRatio="none"
      role="img"
      :aria-label="device.name + label"
    >
      <polygon
        :points="'0,100 ' + points + ' 300,100'"
        fill="currentColor"
        opacity="0.1"
      />
      <polyline
        :points="points"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        vector-effect="non-scaling-stroke"
      />
    </svg>
    <footer>
      <span>{{ start }}</span>
      <span>{{ end }}</span>
    </footer>
  </div>
</template>

<style scoped>
.curve {
  color: rgb(var(--color-secondary));
  font-size: 12px;
}
svg {
  display: block;
  width: 100%;
  min-height: 85px;
  height: calc(var(--dk-pane-height) - 165px);
  max-height: 460px;
  color: var(--group-color);
  margin: 6px 0;
  background: repeating-linear-gradient(
    to bottom,
    rgb(var(--color-default)) 0 1px,
    transparent 1px 25%
  );
  border-bottom: 1px solid rgb(var(--color-default));
}
footer {
  display: flex;
  justify-content: space-between;
}
</style>
