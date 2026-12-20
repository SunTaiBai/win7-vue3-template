<script setup lang="ts">
import { computed, ref } from 'vue'

import { devices } from './devices'
const props = defineProps<{ maintenance?: boolean }>()
const keyword = ref('')
const rows = computed(() =>
  devices.filter(
    (d) =>
      (!props.maintenance || d.task) &&
      [d.code, d.name, d.area, d.task]
        .join(' ')
        .toLowerCase()
        .includes(keyword.value.trim().toLowerCase()),
  ),
)
</script>
<template>
  <section class="demo-page">
    <header>
      <h1>{{ maintenance ? '检修记录' : '设备列表' }}</h1>
      <input
        v-model="keyword"
        type="search"
        placeholder="搜索编号、设备或区域"
        aria-label="搜索设备"
      />
    </header>
    <article>
      <table>
        <thead>
          <tr>
            <th>编号</th>
            <th>设备名称</th>
            <th>所在区域</th>
            <th>{{ maintenance ? '检修任务' : '状态' }}</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="d in rows"
            :key="d.code"
          >
            <td>{{ d.code }}</td>
            <td>{{ d.name }}</td>
            <td>{{ d.area }}</td>
            <td>{{ maintenance ? d.task : d.task ? '检修中' : '正常运行' }}</td>
            <td>{{ d.time }}</td>
          </tr>
          <tr v-if="!rows.length"><td colspan="5">未找到匹配设备</td></tr>
        </tbody>
      </table>
    </article>
  </section>
</template>
