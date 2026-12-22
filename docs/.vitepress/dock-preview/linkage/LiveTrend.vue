<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { useDockPanel } from '@/components/DockLayout'

import { devices } from './devices'
import PowerChart from './PowerChart.vue'

const { channel, selection, visible } = useDockPanel<string>()
const device = computed(() => devices.find((d) => d.id === selection.value))

// 实时功率使用模拟数据，隐藏标签时暂停刷新。
const tick = ref(0)
watch(
  visible,
  (shown, _, cleanup) => {
    if (!shown) return
    const timer = window.setInterval(() => tick.value++, 1000)
    cleanup(() => window.clearInterval(timer))
  },
  { immediate: true },
)
</script>

<template>
  <div
    class="linked-device"
    :data-group="channel"
  >
    <header>
      <small>{{ channel }} 组</small>
      {{ device?.name ?? '等待同组选择设备' }}
    </header>
    <PowerChart
      v-if="device"
      :device="device"
      :tick="tick"
      label="实时功率"
      start="60 秒前"
      end="现在"
    />
  </div>
</template>
