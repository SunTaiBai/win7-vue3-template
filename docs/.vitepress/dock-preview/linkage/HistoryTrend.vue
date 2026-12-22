<script setup lang="ts">
import { computed } from 'vue'

import { useDockPanel } from '@/components/DockLayout'

import { devices } from './devices'
import PowerChart from './PowerChart.vue'

const { channel, selection } = useDockPanel<string>()
const device = computed(() => devices.find((d) => d.id === selection.value))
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
      label="历史功率"
      start="08:00"
      end="09:00"
    />
  </div>
</template>
