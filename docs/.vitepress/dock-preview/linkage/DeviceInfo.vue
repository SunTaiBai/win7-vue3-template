<script setup lang="ts">
import { computed } from 'vue'

import { useDockPanel } from '@/components/DockLayout'

import { devices } from './devices'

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
    <dl v-if="device">
      <dt>设备编号</dt>
      <dd>{{ device.id }}</dd>
      <dt>所属区域</dt>
      <dd>{{ device.area }}</dd>
      <dt>额定功率</dt>
      <dd>{{ device.rated }} kW</dd>
      <dt>额定转速</dt>
      <dd>{{ device.rpm }} rpm</dd>
    </dl>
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
dt {
  color: rgb(var(--color-secondary));
}
dd {
  text-align: right;
}
</style>
