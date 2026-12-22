<script setup lang="ts">
import { useDockPanel } from '@/components/DockLayout'

import { useDevice } from '../devices'
import FlowChart from '../shared/FlowChart.vue'

const device = useDevice()
const { size } = useDockPanel()
</script>

<template>
  <FlowChart
    :device="device"
    :width="size.width"
    hour="09"
    :shift="3"
  />
</template>
