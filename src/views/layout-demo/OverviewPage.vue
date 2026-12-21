<!--
  园区运行概览，展示设备统计与检修任务。
  @author SGJ
-->
<script setup lang="ts">
import { useRouter } from 'vue-router'

import { NButton, NCard, NList, NListItem, NStatistic } from 'naive-ui'

import { devices } from './devices'
/** 用于在概览与业务示例间跳转。 */
const router = useRouter()
/** 具有检修任务的设备子集。 */
const maintenance = devices.filter((d) => d.task)
/** 统计卡片显示的设备总数。 */
const count = devices.length
</script>
<template>
  <section class="demo-page">
    <header>
      <div>
        <h1>运行概览</h1>
        <p>园区设备运行状态 · 演示数据</p>
      </div>
      <NButton
        secondary
        type="primary"
        @click="router.push('/layout/guide')"
      >
        查看接入说明 →
      </NButton>
    </header>
    <div class="demo-metrics">
      <NCard
        v-for="(value, key) in {
          设备总数: count,
          正常运行: count - maintenance.length,
          检修中: maintenance.length,
        }"
        :key="key"
      >
        <NStatistic
          :label="key"
          :value="value"
        >
          <template #suffix>台</template>
        </NStatistic>
      </NCard>
    </div>
    <NCard>
      <header>
        <h2>检修任务</h2>
        <NButton
          text
          type="primary"
          @click="router.push('/layout/devices/maintenance')"
        >
          检修记录 →
        </NButton>
      </header>
      <NList>
        <NListItem
          v-for="d in maintenance"
          :key="d.code"
        >
          <div class="demo-task">
            <b>{{ d.name }}</b>
            <span>{{ d.area }}</span>
            <span>{{ d.task }}</span>
            <time>{{ d.time }}</time>
          </div>
        </NListItem>
      </NList>
    </NCard>
    <NCard>
      <h2>试试标签页缓存</h2>
      <p>
        打开设备列表，输入“水泵”筛选设备。切回运行概览后再打开设备列表，筛选条件会保留。右键标签选择“刷新页面”可重置筛选。
      </p>
      <NButton
        text
        type="primary"
        @click="router.push('/layout/devices/list')"
      >
        打开设备列表 →
      </NButton>
    </NCard>
  </section>
</template>
