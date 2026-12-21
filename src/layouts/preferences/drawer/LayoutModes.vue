<!--
  布局模式缩略图与切换入口。
  @author SGJ
-->
<script setup lang="ts">
import { NTooltip } from 'naive-ui'

import HelpTip from '@/components/HelpTip.vue'

import { modeHints, modeNames } from '../fields/definitions'

import type { LayoutMode } from '../../types'
defineProps<{
  /** 允许用户选择的模式列表。 */
  modes: LayoutMode[]
  /** 当前模式，用于标记选中缩略图。 */
  active: LayoutMode
}>()
defineEmits<{
  /** 通知父级切换到指定模式。 */
  select: [mode: LayoutMode]
}>()
</script>
<template>
  <h3>
    布局模式
    <HelpTip
      label="布局模式"
      help="选择页面结构。每种模式单独保留调整，侧边和混合导航可切换为通栏顶栏。"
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
.standard-prefs .modes {
  grid-template-columns: repeat(3, minmax(0, 100px));
  gap: 16px 20px;
  margin: 8px 0 14px;
}
.standard-prefs button {
  font-weight: 400;
  color: rgb(var(--color-foreground) / 80%);
}
.standard-prefs span {
  height: 76px;
  border: var(--edge);
  background: rgb(var(--color-surface));
  outline-width: 1px;
}
.standard-prefs i {
  border-radius: 2px;
}
.standard-prefs i:first-child {
  inset: 4px 4px auto;
  height: 10px;
}
.standard-prefs .sidebar i:first-child {
  left: 34%;
  background: var(--muted);
}
.standard-prefs .sidebar i:nth-child(2),
.standard-prefs .mixed i:nth-child(2) {
  inset: 4px auto 4px 4px;
  width: 27%;
  background: rgb(var(--color-primary));
}
.standard-prefs .mixed i:nth-child(2) {
  top: 18px;
}
.standard-prefs :is(.horizontal, .mixed, .sidebar) i:first-child:after {
  content: '';
  position: absolute;
  inset: 3px 5px;
  background:
    repeating-linear-gradient(to right, currentColor 0 6px, transparent 6px 11px) left/55% 100%
      no-repeat,
    linear-gradient(currentColor, currentColor) right/5px 100% no-repeat;
  color: white;
  opacity: 0.8;
}
.standard-prefs .sidebar i:first-child:after {
  color: rgb(var(--color-foreground) / 50%);
}
.standard-prefs :is(.sidebar, .mixed) i:nth-child(2):after {
  content: '';
  position: absolute;
  inset: 6px 5px;
  background: repeating-linear-gradient(white 0 3px, transparent 3px 10px);
  opacity: 0.9;
}
.standard-prefs i:last-child {
  inset: 18px 4px 4px 34%;
  background:
    linear-gradient(var(--muted), var(--muted)) bottom/100% 42% no-repeat,
    linear-gradient(90deg, var(--muted) 48%, transparent 48% 52%, var(--muted) 52%) top/100% 51%
      no-repeat;
}
.standard-prefs :is(.industrial, .horizontal, .screen) i:last-child {
  left: 4px;
}
.standard-prefs .industrial i:last-child {
  top: 26px;
}
.standard-prefs .screen i:last-child {
  top: 4px;
}
</style>
