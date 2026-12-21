<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { useDockPanel } from '@/components/DockLayout'

import { devices } from './devices'

const { tab, selection, visible } = useDockPanel()
const device = computed(() => devices.find((d) => d.id === selection.value))
const live = computed(() => tab.value.type === 'trend')

// 演示用的模拟功率。实时图每秒滚动，历史图始终显示同一时段。
const tick = ref(0)
watch(
  [live, visible],
  ([realtime, shown], _, cleanup) => {
    if (!realtime || !shown) return
    const timer = window.setInterval(() => tick.value++, 1000)
    cleanup(() => window.clearInterval(timer))
  },
  { immediate: true },
)

const samples = computed(() => {
  const phase = device.value?.phase ?? 0
  return Array.from({ length: 61 }, (_, i) => {
    const t = (i + tick.value) / 6 + phase
    return 0.62 + 0.16 * Math.sin(t) + 0.08 * Math.cos(2.8 * t + phase)
  })
})
const points = computed(() => samples.value.map((v, i) => `${i * 5},${100 - v * 100}`).join(' '))
</script>

<template>
  <div
    class="linked-device"
    :data-group="tab.channel ?? 'A'"
  >
    <header>
      <small>{{ tab.channel ?? 'A' }} 组</small>
      {{ device?.name ?? '等待同组选择设备' }}
    </header>
    <template v-if="device">
      <dl v-if="tab.type === 'info'">
        <dt>设备编号</dt>
        <dd>{{ device.id }}</dd>
        <dt>所属区域</dt>
        <dd>{{ device.area }}</dd>
        <dt>额定功率</dt>
        <dd>{{ device.rated }} kW</dd>
        <dt>额定转速</dt>
        <dd>{{ device.rpm }} rpm</dd>
      </dl>
      <div
        v-else
        class="curve"
      >
        <span>功率（0 – {{ device.rated }} kW）</span>
        <svg
          viewBox="0 0 300 100"
          preserveAspectRatio="none"
          role="img"
          :aria-label="device.name + (live ? '实时功率' : '历史功率')"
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
          <span>{{ live ? '60 秒前' : '08:00' }}</span>
          <span>{{ live ? '现在' : '09:00' }}</span>
        </footer>
      </div>
    </template>
  </div>
</template>

<style scoped>
dl {
  display: grid;
  grid-template-columns: 1fr auto;
  margin-top: 14px;
}
dt,
dd {
  padding: 10px 2px;
  border-bottom: 1px solid rgb(var(--color-default));
}
dt,
.curve {
  color: rgb(var(--color-secondary));
}
dd {
  text-align: right;
}
.curve {
  font-size: 12px;
}
svg {
  display: block;
  width: 100%;
  height: clamp(85px, calc(var(--dk-pane-height) - 165px), 460px);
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
