<script setup lang="ts">
import { useDockPanel } from '@/components/DockLayout'

const { size } = useDockPanel()
</script>

<template>
  <div class="measure">
    <strong>{{ Math.round(size.width) }} × {{ Math.round(size.height) }}</strong>
    <span>内容宽 × 高（px）</span>
  </div>
</template>

<style scoped>
.measure {
  height: 100%;
  display: grid;
  place-content: center;
  text-align: center;
  gap: 6px;
  font-size: 13px;
  color: rgb(var(--color-secondary));
  background: radial-gradient(rgb(var(--color-accent) / 0.16) 1px, transparent 1px) 0 0 / 16px 16px;
}
.measure strong {
  font-size: clamp(18px, 3vw, 32px);
  font-variant-numeric: tabular-nums;
  color: rgb(var(--color-accent));
}
</style>
