<script setup lang="ts">
import { useDevice } from '../devices'
import EventTable from '../shared/EventTable.vue'

const device = useDevice()
const rows = [
  { time: '10:26:14', message: '出口压力偏高，超过设定上限', level: '严重' },
  { time: '09:58:37', message: '轴承温度超过预警值', level: '重要' },
  { time: '09:43:12', message: '流量低于设定下限', level: '重要' },
  { time: '09:21:05', message: '电机电流波动较大', level: '重要' },
  { time: '08:57:19', message: '振动值超过预警值', level: '重要' },
  { time: '08:44:08', message: '通讯延迟超过 2 秒', level: '重要' },
]
</script>

<template>
  <EventTable
    :device-name="device.name"
    message-title="报警内容"
    :rows="rows"
  />
</template>
