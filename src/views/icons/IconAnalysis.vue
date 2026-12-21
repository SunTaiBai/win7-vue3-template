<!--
  在当前开发服务中按需执行生产分析。展示每个名称的来源、输出大小和引用位置。
  @author SGJ
-->
<script setup lang="ts">
import { computed, ref } from 'vue'

import { NButton, NDrawer, NDrawerContent, NEmpty, NSpin } from 'naive-ui'

import IconLocations from './IconLocations.vue'
import { lastReport, refreshUsage, usage } from './usage'

import type { IconReport, IconSite } from '#/icon-analysis'

defineProps<{ total: number }>()
const show = ref(false)
const loading = ref(false)
const failure = ref('')
const query = ref('')
const filter = ref('全部')
const time = ref('')
const filters = ['全部', '生产代码', '后台清单', '仅源码', '缺失']
const report = computed(() => (loading.value ? undefined : lastReport.value))
const source = computed(() => report.value ?? usage.value)
const locations = computed(() => {
  const result = new Map<string, IconSite[]>()
  for (const site of source.value?.references ?? []) {
    const sites = result.get(site.name) ?? []
    sites.push(site)
    result.set(site.name, sites)
  }
  return result
})
const rows = computed(() => {
  const data = report.value
  const extra = new Set(source.value?.extra)
  const retained = new Set(data?.retained)
  const missing = new Set(data?.missing)
  const all = new Set([...locations.value.keys(), ...extra, ...retained])
  return [...all].sort().map((name) => {
    const labels: string[] = []
    if (missing.has(name)) {
      labels.push('缺失')
    }
    if (retained.has(name)) {
      labels.push('生产代码')
    }
    if (extra.has(name)) {
      labels.push('后台清单')
    }
    if (!labels.length && data && !data.error) {
      labels.push('仅源码')
    }
    return { name, labels, locations: locations.value.get(name) ?? [], bytes: data?.sizes[name] }
  })
})
const visible = computed(() =>
  rows.value.filter(
    (row) =>
      (filter.value === '全部' || row.labels.includes(filter.value)) &&
      row.name.includes(query.value.trim().toLowerCase()),
  ),
)
const stats = computed(() => {
  const data = report.value
  const valid = data && !data.error
  const refs = source.value?.references.length ?? 0
  return [
    ['源码图标', locations.value.size],
    ['引用位置', refs],
    ['重复引用', refs - locations.value.size],
    ['生产代码', valid ? data.retained.length : '—'],
    ['后台清单', source.value?.extra.length ?? 0],
    ['缺失图标', data ? data.missing.length : '—'],
  ]
})
const bytes = computed(() =>
  Object.values(report.value?.sizes ?? {}).reduce((sum, size) => sum + size, 0),
)

async function run() {
  if (loading.value) {
    return
  }
  loading.value = true
  failure.value = ''
  filter.value = '全部'
  void refreshUsage()
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}icon-library/analysis.json`, {
      method: 'POST',
      headers: { 'X-JSJ-Analysis': '1' },
    })
    if (!response.ok) {
      throw new Error()
    }
    lastReport.value = (await response.json()) as IconReport
    time.value = new Date().toLocaleTimeString()
  } catch {
    failure.value = '无法读取分析结果，请重试或运行 npm run icons:check'
    lastReport.value = undefined
  } finally {
    loading.value = false
  }
}
function open() {
  show.value = true
  if (!lastReport.value) {
    void run()
  }
}
defineExpose({ open })
</script>
<template>
  <NDrawer
    v-model:show="show"
    width="min(570px, 100vw)"
  >
    <NDrawerContent
      title="构建分析"
      closable
      :body-content-style="{ padding: '18px 20px' }"
    >
      <div class="analysis">
        <div class="top">
          <span>本地图库 · {{ total.toLocaleString() }} 个</span>
          <NButton
            size="small"
            :loading="loading"
            @click="run"
          >
            重新分析
          </NButton>
        </div>
        <div
          class="summary"
          role="status"
        >
          <template v-if="loading">
            <NSpin :size="18" />
            正在内存中构建，现有 dist 保持不变
          </template>
          <div
            v-else-if="failure || report?.error"
            role="alert"
          >
            {{ failure || report?.error }}
          </div>
          <template v-else-if="report">
            <strong>
              生产输出 {{ Object.keys(report.sizes).length }} 个 SVG ·
              {{ bytes.toLocaleString() }} B
            </strong>
            <span>索引与文件一致 · {{ time }}</span>
          </template>
        </div>
        <dl>
          <div
            v-for="[label, count] in stats"
            :key="label"
          >
            <dt>{{ label }}</dt>
            <dd>{{ count }}</dd>
          </div>
        </dl>
        <details
          v-if="source?.dynamic.length"
          class="warning"
          open
        >
          <summary>发现 {{ source.dynamic.length }} 处动态拼接，请核对 ICON_NAMES</summary>
          <IconLocations :sites="source.dynamic" />
        </details>
        <h3>图标明细</h3>
        <input
          v-model="query"
          type="search"
          placeholder="搜索完整名称或关键词"
          aria-label="搜索分析结果"
        />
        <nav aria-label="分析筛选">
          <button
            v-for="item in filters"
            :key="item"
            type="button"
            :aria-pressed="item === filter"
            @click="filter = item"
          >
            {{ item }}
          </button>
        </nav>
        <p>按图标名统计。仅源码包含开发示例和已被构建移除的引用。</p>
        <NEmpty
          v-if="!visible.length && !loading"
          description="没有匹配的图标"
        />
        <details
          v-for="row in visible"
          :key="row.name"
          class="record"
        >
          <summary>
            <strong>{{ row.name }}</strong>
            <span>
              {{ row.locations.length }} 处{{
                row.bytes === undefined ? '' : ' · ' + row.bytes + ' B'
              }}
            </span>
            <small>{{ row.labels.join(' · ') }}</small>
          </summary>
          <IconLocations
            v-if="row.locations.length"
            :sites="row.locations"
          />
          <p v-else>src 中没有静态引用</p>
        </details>
      </div>
    </NDrawerContent>
  </NDrawer>
</template>
<style scoped>
.analysis {
  font-size: 14px;
  color: rgb(var(--color-foreground));
}
.top,
.summary,
nav {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: space-between;
}
.top,
dt,
p,
small,
.record span {
  color: rgb(var(--color-secondary));
}
.summary {
  margin-top: 16px;
  background: rgb(var(--color-hover));
  color: rgb(var(--color-accent));
  padding: 14px;
  border-radius: var(--radius);
  overflow-wrap: anywhere;
}
.summary span,
p,
small {
  font-size: 12px;
}
[role='alert'] {
  color: rgb(var(--color-error));
}
dl {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px 8px;
  margin: 20px 0;
}
dd {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
}
h3 {
  font-weight: 600;
  margin: 20px 0 10px;
}
input {
  width: 100%;
  height: 38px;
  border-radius: var(--radius);
  background: rgb(var(--color-hover));
  padding: 0 12px;
}
nav {
  justify-content: flex-start;
  gap: clamp(10px, 3vw, 22px);
  margin-top: 8px;
  border-bottom: 1px solid rgb(var(--color-divider));
}
nav button {
  padding: 8px 0;
  border-bottom: 2px solid transparent;
  font-size: 13px;
}
nav button[aria-pressed='true'] {
  color: rgb(var(--color-accent));
  border-color: currentColor;
}
p {
  margin: 9px 0 14px;
}
summary {
  cursor: pointer;
}
.warning {
  color: rgb(var(--color-warning));
}
.record {
  padding: 12px 0;
  border-bottom: 1px solid rgb(var(--color-divider));
}
.record summary {
  overflow-wrap: anywhere;
}
.record strong {
  font-weight: 500;
}
.record span {
  float: right;
  font-size: 13px;
}
.record small {
  display: block;
  padding-left: 16px;
}
.record[open] summary {
  color: rgb(var(--color-accent));
}
</style>
