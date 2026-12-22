<script setup lang="ts">
import { computed, useId } from 'vue'

import { curve } from './curve'

import type { Device } from '../devices'

const props = defineProps<{ device: Device; hour: string; width: number; shift?: number }>()
const gradient = useId()
const ticks = computed(() => (props.width > 480 ? [0, 5, 10, 15, 20, 25, 30] : [0, 10, 20, 30]))
const paths = computed(() =>
  [0, 1].map((i) => curve(props.device.offset, i, 41 + i * 17, props.shift)),
)
</script>

<template>
  <div class="lab-chart">
    <header>
      <h2>{{ device.name }}</h2>
      <span>流量</span>
      <span class="teal">压力</span>
    </header>
    <p>
      流量（m³/h）
      <span>压力（MPa）</span>
    </p>
    <div class="plot">
      <div
        v-for="i in 6"
        :key="i"
        class="tick"
        :style="{ top: (i - 1) * 20 + '%' }"
      >
        <span>{{ 240 - 40 * i }}</span>
        <span>{{ (1.4 - 0.2 * i).toFixed(2) }}</span>
      </div>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        role="img"
        :aria-label="device.name + '流量与压力'"
      >
        <defs>
          <linearGradient
            :id="gradient"
            x1="0"
            x2="0"
            y1="0"
            y2="1"
          >
            <stop
              stop-color="currentColor"
              stop-opacity=".2"
            />
            <stop
              offset="1"
              stop-color="currentColor"
              stop-opacity=".015"
            />
          </linearGradient>
        </defs>
        <path
          :d="paths[0] + ' L100 100 L0 100Z'"
          :fill="'url(#' + gradient + ')'"
        />
        <path
          v-for="(path, i) in paths"
          :key="i"
          :class="{ teal: i === 1 }"
          :d="path"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          vector-effect="non-scaling-stroke"
        />
      </svg>
      <div class="time">
        <span
          v-for="t in ticks"
          :key="t"
        >
          {{ hour }}:{{ String(t).padStart(2, '0') }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.lab-chart {
  padding: 12px;
  --tone: var(--dk-blue);
}
.teal {
  --tone: #00aa9b;
  color: var(--tone);
}
header {
  display: flex;
  align-items: center;
}
.lab-chart {
  height: 100%;
  min-height: 180px;
  display: flex;
  flex-direction: column;
}
header {
  white-space: nowrap;
  padding-bottom: 10px;
}
header span {
  margin-left: 16px;
  margin-left: clamp(9px, 2vw, 28px);
  color: var(--dk-ink);
}
h2 {
  font-size: 1.35em;
  margin-right: auto;
}
header span:last-child {
  margin-right: auto;
}
header span:before {
  content: '';
  display: inline-block;
  width: 26px;
  height: 3px;
  border-radius: 4px;
  background: var(--tone);
  margin-right: 6px;
  vertical-align: middle;
}
.lab-chart p,
.time,
.tick {
  display: flex;
  justify-content: space-between;
  font-size: 0.9em;
  color: var(--dk-muted);
}
.plot {
  position: relative;
  flex: 1;
  margin: 15px 40px 30px;
  border-left: 1px solid var(--dk-line);
  border-right: 1px solid var(--dk-line);
}
.plot svg {
  width: 100%;
  height: 100%;
  position: absolute;
  color: var(--dk-blue);
}
.tick {
  position: absolute;
  width: 100%;
  border-top: 1px dashed var(--dk-line);
}
.tick span {
  position: absolute;
  right: calc(100% + 6px);
  transform: translateY(-50%);
}
.tick span + span {
  right: auto;
  left: calc(100% + 6px);
}
.time {
  position: absolute;
  top: calc(100% + 8px);
  right: -16px;
  left: -16px;
}
</style>
