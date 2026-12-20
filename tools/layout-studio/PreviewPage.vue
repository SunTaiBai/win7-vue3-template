<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
const route = useRoute()
const keyword = ref('')
const rows = [
  ['东区 · 01', '供水泵站', '正常', '12:08:30'],
  ['南区 · 02', '配电中心', '正常', '12:08:24'],
  ['北区 · 03', '调度中心', '检修', '12:07:58'],
  ['西区 · 04', '监测站', '正常', '12:07:12'],
]
</script>
<template>
  <section class="preview">
    <h2>{{ route.meta.title }}</h2>
    <div class="metrics">
      <div
        v-for="(v, k) in { 接入设备: 128, 在线设备: 124, 检修设备: 4, 在线率: '96.9%' }"
        :key="k"
      >
        {{ k }}
        <strong>{{ v }}</strong>
      </div>
    </div>
    <article>
      <header>
        站点运行状态
        <input
          v-model="keyword"
          placeholder="筛选站点"
          aria-label="筛选站点"
        />
      </header>
      <table>
        <thead>
          <tr>
            <th
              v-for="v in ['站点编号', '站点名称', '状态', '上报时间']"
              :key="v"
            >
              {{ v }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in rows.filter((r) => r.join('').includes(keyword))"
            :key="row[0]"
          >
            <td
              v-for="value in row"
              :key="value"
              :class="{ ok: value === '正常', warning: value === '检修' }"
            >
              {{ value }}
            </td>
          </tr>
        </tbody>
      </table>
    </article>
  </section>
</template>
<style scoped>
.preview {
  padding: 12px;
}
h2 {
  margin: 0 0 22px;
  font-size: 22px;
}
.metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 16px;
}
.metrics div,
article {
  background: rgb(var(--color-surface));
  padding: 22px;
  border-radius: 10px;
}
strong {
  display: block;
  font-size: 30px;
  margin-top: 12px;
  font-variant-numeric: tabular-nums;
}
article {
  margin-top: 18px;
  overflow: auto;
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 17px;
  font-weight: 600;
}
table {
  width: 100%;
  margin-top: 18px;
  border-collapse: collapse;
  text-align: left;
  white-space: nowrap;
}
th,
td {
  padding: 17px;
  border-bottom: 1px solid #8998af30;
}
th {
  background: rgb(var(--color-background));
}
.ok {
  color: #0daf82;
}
.warning {
  color: #dc9224;
}
</style>
