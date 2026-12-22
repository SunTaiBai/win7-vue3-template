<script setup lang="ts">
import { useDevice } from '../devices'
import EventTable from '../shared/EventTable.vue'

const device = useDevice()
const rows = [
  { time: '10:26:14', message: '已刷新设备采样数据', level: '信息' },
  { time: '09:58:37', message: '已同步运行参数', level: '信息' },
  { time: '09:43:12', message: '上报设备运行状态', level: '信息' },
  { time: '09:21:05', message: '已完成定时巡检', level: '信息' },
  { time: '08:57:19', message: '控制器连接成功', level: '信息' },
  { time: '08:44:08', message: '启动数据采集', level: '信息' },
]
</script>

<template>
  <EventTable
    :device-name="device.name"
    message-title="事件内容"
    :rows="rows"
  />
</template>
