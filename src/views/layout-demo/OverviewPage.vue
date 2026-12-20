<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { devices } from './devices'
const maintenance = devices.filter((d) => d.task)
const count = devices.length
</script>
<template>
  <section class="demo-page">
    <header>
      <div>
        <h1>运行概览</h1>
        <p>园区设备运行状态 · 演示数据</p>
      </div>
      <RouterLink
        class="demo-button"
        to="/layout-demo/guide"
      >
        查看接入说明 →
      </RouterLink>
    </header>
    <div class="demo-metrics">
      <article
        v-for="(value, key) in {
          设备总数: count,
          正常运行: count - maintenance.length,
          检修中: maintenance.length,
        }"
        :key="key"
      >
        <span>{{ key }}</span>
        <strong>
          {{ value }}
          <small>台</small>
        </strong>
      </article>
    </div>
    <article>
      <header>
        <h2>检修任务</h2>
        <RouterLink to="/layout-demo/devices/maintenance">检修记录 →</RouterLink>
      </header>
      <div
        v-for="d in maintenance"
        :key="d.code"
        class="demo-task"
      >
        <b>{{ d.name }}</b>
        <span>{{ d.area }}</span>
        <span>{{ d.task }}</span>
        <time>{{ d.time }}</time>
      </div>
    </article>
    <article>
      <h2>试试标签页缓存</h2>
      <p>
        打开设备列表，输入“水泵”筛选设备。切回运行概览后再打开设备列表，筛选条件会保留。右键标签选择“刷新页面”可重置筛选。
      </p>
      <RouterLink to="/layout-demo/devices/list">打开设备列表 →</RouterLink>
    </article>
  </section>
</template>
