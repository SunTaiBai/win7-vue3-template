<script setup lang="ts">
import { computed } from 'vue'

import { useDevice } from '../devices'

const device = useDevice()
const sections = computed(() => {
  const { id, zone, name, offset } = device.value
  return [
    {
      title: '基本信息',
      rows: [
        ['设备名称', name],
        ['设备编号', id],
        ['所属车间', zone],
        ['设备类型', name.startsWith('风') ? '轴流风机' : '离心泵'],
        ['运行状态', '运行中'],
        [
          '安装位置',
          `${String.fromCharCode(65 + Math.floor(offset / 3))} 区 · ${(offset % 3) + 1} 号基础`,
        ],
        ['投运日期', '2024-03-15'],
      ],
    },
    {
      title: '运行参数',
      rows: [
        ['额定流量', `${180 + offset * 5} m³/h`],
        ['额定压力', '1.20 MPa'],
        ['额定功率', `${75 + offset} kW`],
        ['当前转速', `${1480 - offset * 8} rpm`],
      ],
    },
  ]
})
</script>

<template>
  <div class="lab-info">
    <details
      v-for="s in sections"
      :key="s.title"
      open
    >
      <summary>{{ s.title }}</summary>
      <table>
        <tbody>
          <tr
            v-for="row in s.rows"
            :key="row[0]"
          >
            <td>{{ row[0] }}</td>
            <td>
              <i v-if="row[1] === '运行中'" />
              {{ row[1] }}
            </td>
          </tr>
        </tbody>
      </table>
    </details>
  </div>
</template>

<style scoped>
.lab-info {
  padding: 12px;
}
summary {
  cursor: pointer;
  user-select: none;
  font-weight: 600;
}
i {
  display: inline-block;
  width: 0.7em;
  height: 0.7em;
  border-radius: 50%;
  margin-right: 7px;
  background: #20aa45;
}
table {
  border-collapse: collapse;
  width: 100%;
  font-variant-numeric: tabular-nums;
}
td,
summary {
  border: 1px solid var(--dk-line);
  padding: 3px 9px;
  text-align: left;
  white-space: nowrap;
}
summary {
  background: var(--dk-soft);
}
.lab-info details + details {
  margin-top: 10px;
}
.lab-info td:first-child {
  width: 42%;
}
@media (max-width: 1100px) {
  td {
    padding: 3px 6px;
  }
}
</style>
