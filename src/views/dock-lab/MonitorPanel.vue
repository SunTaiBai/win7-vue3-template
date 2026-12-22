<script setup lang="ts">
import { computed, ref } from 'vue'

import { useDockPanel } from '@/components/DockLayout'
import AppIcon from '@/components/icons/AppIcon.vue'

const { tab, selection, publish, size } = useDockPanel()

const type = computed(() => tab.value.type)
const keyword = ref('')
const workshops = ['一号车间', '二号车间', '三号车间']
const list = workshops.flatMap((zone, index) =>
  ['水泵 01', '水泵 02', '风机 01'].map((name, i) => ({
    zone,
    name,
    id: `${i === 2 ? 'F' : 'P'}-0${index + 1}0${i + 1}`,
    offset: index * 3 + i,
  })),
)
const device = computed(
  () => list.find((d) => d.id === selection.value) ?? (list[0] as (typeof list)[number]),
)
const filtered = computed(() =>
  list.filter((d) =>
    (d.name + d.zone + d.id).toLowerCase().includes(keyword.value.trim().toLowerCase()),
  ),
)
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
const alarms = [
  '出口压力偏高，超过设定上限',
  '轴承温度超过预警值',
  '流量低于设定下限',
  '电机电流波动较大',
  '振动值超过预警值',
  '通讯延迟超过 2 秒',
]
const logs = [
  '已刷新设备采样数据',
  '已同步运行参数',
  '上报设备运行状态',
  '已完成定时巡检',
  '控制器连接成功',
  '启动数据采集',
]
const times = ['10:26:14', '09:58:37', '09:43:12', '09:21:05', '08:57:19', '08:44:08']
const metrics = computed(() => [
  { name: '流量', value: (156.8 + device.value.offset * 2.6).toFixed(1), unit: 'm³/h' },
  { name: '压力', value: (0.86 + device.value.offset * 0.03).toFixed(2), unit: 'MPa' },
  { name: '电机电流', value: (72.4 + device.value.offset * 1.5).toFixed(1), unit: 'A' },
])
const curve = (line: number, spark = false) => {
  const phase = device.value.offset * 0.5 + line * 0.4 + (type.value === 'history' ? 3 : 0)
  return Array.from({ length: 121 }, (_, i) => {
    const x = i / 120
    const y =
      (spark ? 58 : 41 + line * 17) -
      x * 16 +
      Math.sin(x * 12 + phase) * 8 -
      Math.sin(x * 29 + phase) * 3 +
      Math.cos(x * 55 + phase) * 1.1 +
      Math.cos(x * 5) * 6
    return `${(i ? 'L' : 'M') + (x * 100).toFixed(2)} ${y.toFixed(2)}`
  }).join('')
}
const gradient = computed(() => `fill-${tab.value.id.replace(/[^a-z0-9-]/gi, '')}`)
const ticks = computed(() =>
  size.value.width > 480 ? [0, 5, 10, 15, 20, 25, 30] : [0, 10, 20, 30],
)
</script>
<template>
  <div
    v-if="type === 'tree'"
    class="lab-tree"
  >
    <label>
      <AppIcon name="ion:search-outline" />
      <input
        v-model="keyword"
        placeholder="搜索设备名称、编号"
        aria-label="搜索设备"
      />
    </label>
    <template
      v-for="zone in workshops"
      :key="zone"
    >
      <details
        v-if="filtered.some((d) => d.zone === zone)"
        open
      >
        <summary>
          <AppIcon name="ion:folder-outline" />
          {{ zone }}
        </summary>
        <button
          v-for="d in filtered.filter((t) => t.zone === zone)"
          :key="d.id"
          :class="{ selected: d.id === device.id }"
          @click="publish(d.id)"
        >
          <AppIcon
            :name="d.name.startsWith('风') ? 'ion:cog-outline' : 'ion:hardware-chip-outline'"
          />
          {{ d.name }}
          <i />
        </button>
      </details>
    </template>
    <p v-if="!filtered.length">未找到设备</p>
  </div>
  <div
    v-else-if="type === 'info'"
    class="lab-info"
  >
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
  <div
    v-else-if="type === 'alarm' || type === 'log'"
    class="lab-events"
  >
    <table>
      <thead>
        <tr>
          <th>时间</th>
          <th>设备</th>
          <th>{{ type === 'alarm' ? '报警内容' : '事件内容' }}</th>
          <th>等级</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(event, i) in type === 'alarm' ? alarms : logs"
          :key="event"
        >
          <td>{{ times[i] }}</td>
          <td>{{ device.name }}</td>
          <td>{{ event }}</td>
          <td>
            <i :class="{ critical: type === 'alarm' && !i, warn: type === 'alarm' && i }" />
            {{ type === 'log' ? '信息' : i ? '重要' : '严重' }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <div
    v-else-if="type === 'live'"
    class="lab-metrics"
  >
    <div
      v-for="(m, i) in metrics"
      :key="m.name"
      :class="{ teal: i === 1 }"
    >
      <b>{{ m.name }}</b>
      <strong>{{ m.value }}</strong>
      {{ m.unit }}
      <svg
        v-if="size.width > 300"
        viewBox="0 15 100 75"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          :d="curve(i, true) + ' L100 90 L0 90Z'"
          fill="currentColor"
          opacity=".09"
        />
        <path
          :d="curve(i, true)"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          vector-effect="non-scaling-stroke"
        />
      </svg>
    </div>
  </div>
  <div
    v-else
    class="lab-chart"
  >
    <header>
      <h2>{{ device.name }}</h2>
      <span>流量</span>
      <span class="teal">压力</span>
    </header>
    <p>
      流量（m³/h）
      <span>压力（MPa）</span>
    </p>
    <div class="plot">
      <div
        v-for="i in 6"
        :key="i"
        class="tick"
        :style="{ top: (i - 1) * 20 + '%' }"
      >
        <span>{{ 240 - 40 * i }}</span>
        <span>{{ (1.4 - 0.2 * i).toFixed(2) }}</span>
      </div>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        role="img"
        :aria-label="device.name + '流量与压力'"
      >
        <defs>
          <linearGradient
            :id="gradient"
            x1="0"
            x2="0"
            y1="0"
            y2="1"
          >
            <stop
              stop-color="currentColor"
              stop-opacity=".2"
            />
            <stop
              offset="1"
              stop-color="currentColor"
              stop-opacity=".015"
            />
          </linearGradient>
        </defs>
        <path
          :d="curve(0) + ' L100 100 L0 100Z'"
          :fill="'url(#' + gradient + ')'"
        />
        <path
          v-for="i in [0, 1]"
          :key="i"
          :class="{ teal: i === 1 }"
          :d="curve(i)"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          vector-effect="non-scaling-stroke"
        />
      </svg>
      <div class="time">
        <span
          v-for="t in ticks"
          :key="t"
        >
          {{ type === 'history' ? '09' : '10' }}:{{ String(t).padStart(2, '0') }}
        </span>
      </div>
    </div>
  </div>
</template>
<style scoped>
.lab-tree,
.lab-events,
.lab-info,
.lab-metrics,
.lab-chart {
  padding: 12px;
  --tone: var(--dk-blue);
}
.teal {
  --tone: #00aa9b;
  color: var(--tone);
}
.lab-tree label,
.lab-tree button,
.lab-metrics > div,
header {
  display: flex;
  align-items: center;
  gap: 8px;
}
.lab-tree label {
  border: 1px solid var(--dk-line);
  border-radius: var(--dk-radius);
  color: var(--dk-muted);
  padding: 5px 8px;
  margin-bottom: 10px;
}
input {
  background: none;
  outline: none;
  width: 100%;
  min-width: 0;
}
label:focus-within {
  border-color: var(--dk-blue);
}
summary {
  cursor: pointer;
  user-select: none;
  font-weight: 600;
}
.lab-tree summary {
  padding: 6px;
}
.lab-tree .app-icon {
  font-size: 1.3em;
}
summary .app-icon {
  color: var(--dk-blue);
  margin: 0 9px 0 5px;
}
.lab-tree button {
  padding: 6px 10px 6px 20%;
  width: 100%;
  border-radius: var(--dk-radius);
}
.lab-tree button:hover {
  background: var(--dk-soft);
}
.lab-tree .selected {
  background: rgb(var(--color-selected));
  color: var(--dk-blue);
}
i {
  display: inline-block;
  width: 0.7em;
  height: 0.7em;
  border-radius: 50%;
  margin-right: 7px;
  background: #20aa45;
}
.lab-tree i {
  margin-left: auto;
  margin-right: 0;
}
.warn {
  background: #ed8d11;
}
.critical {
  background: #e3423b;
}
table {
  border-collapse: collapse;
  width: 100%;
  font-variant-numeric: tabular-nums;
}
td,
th,
.lab-info summary {
  border: 1px solid var(--dk-line);
  padding: 5px 10px;
  text-align: left;
  white-space: nowrap;
}
th,
.lab-info summary {
  background: var(--dk-soft);
  font-weight: 600;
}
.lab-info details + details {
  margin-top: 10px;
}
.lab-info td:first-child {
  width: 42%;
}
.lab-info td,
.lab-info summary {
  padding: 3px 9px;
}
.lab-events td,
.lab-events th {
  padding: 7px 10px;
}
.lab-metrics {
  display: grid;
  grid-template-rows: repeat(3, minmax(58px, 1fr));
  height: 100%;
  gap: 10px;
}
.lab-metrics > div {
  border: 1px solid var(--dk-line);
  padding: 6px 10px;
  border-radius: var(--dk-radius);
  color: var(--dk-ink);
}
.lab-metrics b {
  min-width: 4em;
}
.lab-metrics strong {
  font-size: clamp(1.25em, 2.1vw, 2.1em);
  color: var(--tone);
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}
.lab-metrics svg {
  width: 34%;
  height: 85%;
  min-width: 40px;
  margin-left: auto;
  flex-shrink: 1;
  border-left: 1px solid var(--dk-line);
  padding-left: 9px;
  color: var(--tone);
}
.lab-chart {
  height: 100%;
  min-height: 180px;
  display: flex;
  flex-direction: column;
}
header {
  white-space: nowrap;
  padding-bottom: 10px;
}
header span {
  margin-left: 16px;
  margin-left: clamp(9px, 2vw, 28px);
  color: var(--dk-ink);
}
h2 {
  font-size: 1.35em;
  margin-right: auto;
}
header span:last-child {
  margin-right: auto;
}
header span:before {
  content: '';
  display: inline-block;
  width: 26px;
  height: 3px;
  border-radius: 4px;
  background: var(--tone);
  margin-right: 6px;
  vertical-align: middle;
}
.lab-chart p,
.time,
.tick {
  display: flex;
  justify-content: space-between;
  font-size: 0.9em;
  color: var(--dk-muted);
}
.plot {
  position: relative;
  flex: 1;
  margin: 15px 40px 30px;
  border-left: 1px solid var(--dk-line);
  border-right: 1px solid var(--dk-line);
}
.plot svg {
  width: 100%;
  height: 100%;
  position: absolute;
  color: var(--dk-blue);
}
.tick {
  position: absolute;
  width: 100%;
  border-top: 1px dashed var(--dk-line);
}
.tick span {
  position: absolute;
  right: calc(100% + 6px);
  transform: translateY(-50%);
}
.tick span + span {
  right: auto;
  left: calc(100% + 6px);
}
.time {
  position: absolute;
  top: calc(100% + 8px);
  right: -16px;
  left: -16px;
}
@media (max-width: 1100px) {
  .lab-info td,
  .lab-events td,
  th {
    padding: 3px 6px;
  }
}
</style>
