<!--
  按明暗模式管理主题变量的搜索、修改与导入导出。
  @author SGJ
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { NButton, NSelect, useMessage } from 'naive-ui'

import HelpTip from '@/components/HelpTip.vue'
import { useTheme } from '@/core'
import { effectiveEdits, validEdit } from '@/core/theme/edits'
import { readTextFile } from '@/core/utils/readTextFile'

import VariableField from './VariableField.vue'
import { nativeFields, projectFields } from './variables'

import type { ThemeEdits } from '@/core/theme/types'
/** 变量来源及当前使用场景。 */
const props = defineProps<{
  /** 切换 Naive UI 原生变量与项目变量。 */
  native: boolean
  /** 标识编辑器是否位于主题实验室。 */
  inLab: boolean
}>()
/** 读取当前主题并提交分模式变量。 */
const { preferences, tokens, dark, setEdits } = useTheme()
/** 提示变量导入导出结果。 */
const message = useMessage()
/** 关键词、分组、仅看修改项和文件选择器。 */
const query = ref(''),
  category = ref(''),
  modified = ref(false),
  file = ref<HTMLInputElement>()
/** 按解析后的明暗状态选择变量集。 */
const mode = computed(() => (dark.value ? 'dark' : 'light'))
/** 当前明暗模式下用户明确修改的字段。 */
const changes = computed(() => preferences.value.edits?.[mode.value] ?? {})
/** 按变量来源生成编辑项。 */
const fields = computed(() =>
  props.native ? nativeFields(tokens.value) : projectFields(tokens.value),
)
/** 从字段提取去重后的分组选项。 */
const groups = computed(() =>
  [...new Set(fields.value.map((f) => f.group))].map((g) => ({ label: g, value: g })),
)
/** 兼容模板标签写法，例如 n-input、n-date-picker 和 n-tree-select。 */
const keywords = computed(() =>
  query.value
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => (word.startsWith('n-') ? word.replaceAll('-', '') : word)),
)
/** 叠加修改状态、分组和多关键词筛选。 */
const matches = computed(() => {
  const words = keywords.value
  if (!modified.value && !category.value && !words.length) return fields.value
  return fields.value.filter(
    (f) =>
      (!modified.value || changes.value[f.path] !== undefined) &&
      (!category.value || category.value === f.group) &&
      words.every((q) => `${f.group} N${f.path} ${f.help}`.toLowerCase().includes(q)),
  )
})
/** 当前最多渲染的字段数。 */
const limit = ref(30)
/** 用于管理滚动位置的字段列表。 */
const list = ref<HTMLElement>()
watch([query, category, modified], () => {
  limit.value = 30
  list.value?.scrollTo(0, 0)
})
/** 按路径更新当前模式的变量，保留另一模式的修改。 */
function set(path: string, value?: string) {
  const current = { ...changes.value }
  if (value === undefined) delete current[path]
  else current[path] = value
  setEdits({ ...preferences.value.edits, [mode.value]: current })
}
/** 确认后撤销当前明暗模式的全部个人变量覆盖。 */
function clear() {
  if (window.confirm('还原当前模式下的全部项目样式和 Naive UI 变量？'))
    setEdits({ ...preferences.value.edits, [mode.value]: {} })
}
/** 导出主题变量配置文件。 */
function download() {
  const edits = preferences.value.edits
  const exported = { light: effectiveEdits('light', edits), dark: effectiveEdits('dark', edits) }
  const url = URL.createObjectURL(
    new Blob([`${JSON.stringify(exported, null, 2)}\n`], {
      type: 'application/json',
    }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = 'variables.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
/** 读取并校验上传的变量配置。 */
async function upload() {
  const input = file.value,
    source = input?.files?.[0]
  if (!input || !source) return
  input.value = ''
  try {
    if (source.size > 1024 * 1024) throw new Error('文件超过 1 MB')
    const data: unknown = JSON.parse(await readTextFile(source))
    if (!data || typeof data !== 'object' || Array.isArray(data))
      throw new Error('需要主题变量 JSON 对象')
    const next: ThemeEdits = {}
    for (const [key, values] of Object.entries(data)) {
      if (
        (key !== 'light' && key !== 'dark') ||
        !values ||
        typeof values !== 'object' ||
        Array.isArray(values)
      )
        throw new Error('需要 light 或 dark 分组')
      const group: Record<string, string> = {}
      // 两种模式的变量清单不完全相同，按文件中的目标模式校验。
      const all = [
        ...nativeFields({ ...tokens.value, dark: key === 'dark' }),
        ...projectFields(tokens.value),
      ]
      const allowed = new Map(all.map((f) => [f.path, f]))
      for (const [path, value] of Object.entries(values)) {
        const field = allowed.get(path)
        if (
          !field ||
          typeof value !== 'string' ||
          !validEdit(path, value) ||
          (field.kind === 'color' && !CSS.supports('color', value))
        )
          throw new Error(`无效变量 ${path}`)
        group[path] = value
      }
      next[key] = group
    }
    if (!window.confirm('用导入内容替换浅色和深色的高级设置？基础设置保持不变。')) return
    setEdits(next)
    message.success('已导入主题变量')
  } catch (e) {
    message.error(e instanceof Error ? e.message : '导入失败')
  }
}
</script>
<template>
  <div
    class="theme-variables min-w-0 px-4 pb-4"
    :class="{ 'lab-variables': inLab }"
  >
    <p class="mb-3 text-xs leading-5 text-secondary">
      {{ dark ? '深色' : '浅色' }}模式 · 所有皮肤共享，清空可恢复继承
    </p>
    <input
      v-model="query"
      type="search"
      aria-label="搜索主题变量"
      placeholder="搜索组件、变量名或中文说明"
      class="control mb-2 w-full border border-default bg-surface px-2 text-sm"
    />
    <NSelect
      :value="category || null"
      :options="groups"
      filterable
      clearable
      placeholder="全部分组"
      aria-label="选择变量分组"
      @update:value="(v) => (category = v ?? '')"
    />
    <div class="my-3 flex flex-wrap justify-between text-xs">
      <label>
        <input
          v-model="modified"
          type="checkbox"
        />
        仅已修改
      </label>
      <span class="text-secondary">{{ matches.length }} / {{ fields.length }} 项</span>
    </div>
    <div
      ref="list"
      class="list"
    >
      <template
        v-for="(field, i) in matches.slice(0, limit)"
        :key="field.path"
      >
        <div
          v-if="field.group !== matches[i - 1]?.group"
          class="sticky top-0 z-10 rounded bg-hover px-2 py-2 text-sm font-semibold"
        >
          {{ field.group }}
        </div>
        <VariableField
          :field="field"
          :changed="changes[field.path] !== undefined"
          @change="(value) => set(field.path, value)"
        />
      </template>
      <p
        v-if="!matches.length"
        class="py-6 text-center text-sm text-secondary"
      >
        没有匹配的变量
      </p>
      <NButton
        v-if="limit < matches.length"
        block
        class="mt-3"
        @click="limit += 30"
      >
        再显示 30 项
      </NButton>
    </div>
    <div class="actions mt-3 flex flex-wrap items-center border-t border-default pt-1">
      <NButton
        size="small"
        @click="file?.click()"
      >
        导入
      </NButton>
      <NButton
        size="small"
        @click="download"
      >
        导出变量
      </NButton>
      <NButton
        size="small"
        :disabled="!Object.keys(changes).length"
        @click="clear"
      >
        还原本模式
      </NButton>
      <HelpTip
        label="变量导出"
        help="导出包含两种模式的高级变量。替换 src/config/themes/variables.json 后重新打包。基础设置单独复制。"
      />
      <input
        ref="file"
        type="file"
        hidden
        accept=".json"
        @change="upload"
      />
    </div>
  </div>
</template>
<style scoped>
/* 旧版 Chromium 的 Flex 不支持 gap，换行时也要保留操作间距。 */
.actions > * {
  margin: 8px 8px 0 0;
}
.list {
  max-height: 52vh;
  max-height: clamp(300px, 52vh, 720px);
  overflow: auto;
  overscroll-behavior: contain;
  padding-right: 5px;
}
.lab-variables .list {
  overscroll-behavior: auto;
}
@media (min-width: 768px) {
  .lab-variables {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-height: 0;
    overflow: auto;
  }
  .lab-variables > * {
    flex-shrink: 0;
  }
  .lab-variables .list {
    flex: 1 0 10rem;
    max-height: none;
    scroll-padding-top: 3rem;
  }
}
/* 矮屏合并成一个滚动区，避免列表被搜索栏和底部操作挤到只剩一行。 */
@media (min-width: 768px) and (max-height: 699px) {
  .lab-variables .list {
    flex: none;
    overflow: visible;
  }
}
</style>
