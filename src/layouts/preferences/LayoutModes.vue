<script setup lang="ts">
import { NTooltip } from 'naive-ui'

import HelpTip from '@/components/HelpTip.vue'

import { modeHints, modeNames } from './fields'

import type { LayoutMode } from '../types'
defineProps<{ modes: LayoutMode[]; active: LayoutMode }>()
defineEmits<{ select: [mode: LayoutMode] }>()
</script>
<template>
  <h3>
    布局模式
    <HelpTip
      label="布局模式"
      help="选择页面结构。每种模式单独保留调整，只有工业布局支持装饰背景。"
    />
  </h3>
  <div class="modes">
    <NTooltip
      v-for="mode in modes"
      :key="mode"
    >
      <template #trigger>
        <button
          :aria-pressed="mode === active"
          @click="$emit('select', mode)"
        >
          <span :class="mode">
            <i />
            <i />
            <i />
          </span>
          {{ modeNames[mode] }}
        </button>
      </template>
      {{ modeHints[mode] }}
    </NTooltip>
  </div>
</template>
<style scoped>
.modes {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  margin: 12px 2px 22px;
}
button {
  display: grid;
  gap: 7px;
  padding: 0;
  font-size: 12px;
  color: rgb(var(--color-secondary));
}
button[aria-pressed='true'] {
  color: rgb(var(--color-accent));
  font-weight: 600;
}
span {
  display: block;
  position: relative;
  height: 54px;
  border-radius: 6px;
  background: rgb(var(--color-foreground) / 0.08);
  overflow: hidden;
  border: 1px solid rgb(var(--color-default));
  outline: 2px solid transparent;
  outline-offset: 0;
  transition:
    outline-color 0.15s,
    transform 0.2s;
}
button:hover span,
button[aria-pressed='true'] span {
  outline-color: rgb(var(--color-primary));
}
@media (prefers-reduced-motion: no-preference) {
  button:hover span {
    transform: translateY(-2px);
  }
}
i {
  position: absolute;
  background: rgb(var(--color-primary) / 0.4);
}
i:first-child {
  inset: 0 0 auto;
  height: 22%;
}
i:nth-child(2) {
  inset: 0 auto 0 0;
  width: 24%;
  background: rgb(var(--color-primary));
}
i:last-child {
  inset: 32% 6% 10% 30%;
  background: rgb(var(--color-surface));
  border-radius: 3px;
}
.horizontal i:nth-child(2),
.screen i:not(:last-child) {
  display: none;
}
.horizontal i:first-child,
.mixed i:first-child {
  background: rgb(var(--color-primary));
}
.horizontal i:last-child,
.industrial i:last-child {
  left: 6%;
}
.mixed i:nth-child(2) {
  top: 23%;
  background: rgb(var(--color-primary) / 0.45);
}
.industrial i:first-child {
  background: #113968;
}
.industrial i:nth-child(2) {
  width: 48%;
  height: 28%;
  left: 26%;
  clip-path: polygon(0 0, 100% 0, 85% 100%, 15% 100%);
}
.screen i:last-child {
  inset: 10% 6%;
}
</style>
