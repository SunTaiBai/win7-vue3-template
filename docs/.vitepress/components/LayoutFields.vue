<!--
  复用偏好字段和分区规则，查询字段用途、控件范围及默认值。
  @author SGJ
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { resolveLayout } from '../../../src/layouts/config/modes'
import { appearanceGroups, names } from '../../../src/layouts/preferences/appearance/groups'
import { readValue } from '../../../src/layouts/preferences/editor/values'
import {
  brand,
  dimensions,
  type Field,
  group as groupFields,
  menu,
  modeNames,
  navigation,
  paddingFields,
  regions,
  select,
  typography,
  visibility,
} from '../../../src/layouts/preferences/fields/definitions'
import { controls, visibleStyle } from '../../../src/layouts/preferences/fields/sections'
import { modeConfig, modeTheme } from '../../../src/layouts/project'
import { resolveStyle } from '../../../src/layouts/styles/resolve'

import type { LayoutProject } from '../../../src/layouts/project'
import type { LayoutMenuItem, LayoutMode } from '../../../src/layouts/types'

const props = defineProps<{ project: LayoutProject; query: string; menus: LayoutMenuItem[] }>()
const emit = defineEmits<{ locate: [key: string, mode: LayoutMode] }>()
const all = ref(false)
const search = ref(props.query)
watch(
  () => props.query,
  (value) => {
    search.value = value
    all.value = false
  },
)

/** 使用控件元数据生成各模式的字段，条件项保留说明，只有当前可见的字段提供定位。 */
function fields(mode: LayoutMode) {
  const config = resolveLayout(modeConfig(props.project, mode))
  const defaults = resolveLayout({ mode })
  const theme = modeTheme(mode, props.project)
  const style = resolveStyle(
    config,
    theme
      ? { dark: theme.mode === 'dark', fontSize: theme.fontSize, radius: theme.radius }
      : undefined,
  )
  const { visible, available } = controls(config, props.menus, style, () => true)
  const industrial = mode === 'industrial'
  const rows: {
    field: Field
    group: string
    available: boolean
    mode: LayoutMode
    value: unknown
  }[] = []
  function add(group: string, field: Field, available = true) {
    const value = readValue(defaults, field.key) ?? field.fallback
    rows.push({ field, group, mode, value, available })
  }
  for (const [label, items] of Object.entries({
    布局: [...visibility, ...dimensions],
    标题: brand,
    导航: [...menu, ...paddingFields, ...(industrial ? typography : [])],
    菜单分组: [...navigation, ...groupFields('left'), ...groupFields('right')],
  })) {
    for (const f of items) if (visible(f)) add(label, f)
  }
  if (industrial) {
    for (const [title, key] of Object.entries(regions)) {
      if (!available.includes(title)) continue
      add(title, {
        key: key ? `${key}.background` : 'background',
        kind: 'paint',
        label: '背景图层',
        help: '支持图片、渐变、尺寸与偏移。菜单还可分别设置悬浮、选中和禁用状态。',
      })
    }
  } else {
    add(
      '外观',
      select(
        'appearance.preset',
        '风格预设',
        '未单独覆盖的字段跟随预设和当前主题。',
        names,
        'default',
      ),
    )
    for (const area of appearanceGroups(config, () => true)) {
      for (const field of area.fields)
        add(area.title, field, !!visibleStyle(field, style, area.menuArea))
      for (const state of area.states)
        for (const field of state.fields)
          add(`${area.title} · ${state.label}`, field, !!visibleStyle(field, style, area.menuArea))
    }
  }
  return rows
}

const rows = computed(() => {
  const term = search.value
    .toLowerCase()
    .trim()
    .replace(/^modes\.\w+\./, '')
  const modes = all.value
    ? (Object.keys(modeNames) as LayoutMode[])
    : [props.project.mode ?? 'sidebar']
  return modes
    .flatMap(fields)
    .filter(({ field, group, mode }) =>
      (field.label + field.key + field.help + group + modeNames[mode]).toLowerCase().includes(term),
    )
})
const limit = ref(30)
watch([search, all], () => (limit.value = 30))
/** 控件约束和基础值，复杂图层不在列表中展开。 */
function hint(field: Field, value: unknown) {
  const kind = field.choices
    ? Object.keys(field.choices).join(' / ')
    : {
        switch: 'boolean',
        text: 'string',
        length: 'number | string',
        paint: '图层',
        edges: '数字或四边值',
        color: '颜色',
        number: 'number',
        select: '枚举',
      }[field.kind]
  const range = field.min !== undefined ? ` ${field.min} – ${field.max ?? '∞'}` : ''
  return (
    kind +
    range +
    (value !== undefined && typeof value !== 'object' ? ` · 默认 ${String(value)}` : '')
  )
}
</script>
<template>
  <div class="lookup">
    <input
      v-model="search"
      type="search"
      placeholder="搜字段名、中文用途，如侧栏宽度"
      aria-label="搜索配置字段"
    />
    <label>
      <input
        v-model="all"
        type="checkbox"
      />
      全部模式
    </label>
  </div>
  <div class="results">
    <p v-if="!rows.length">当前没有匹配项，可勾选“全部模式”或打开对应区域。</p>
    <article
      v-for="{ mode, field, group, available, value } in rows.slice(0, limit)"
      :key="mode + field.key"
    >
      <button
        :disabled="!available"
        @click="emit('locate', field.key, mode)"
      >
        {{ available ? '定位 ↗' : '需启用' }}
      </button>
      <strong>{{ field.label }}</strong>
      · {{ all ? modeNames[mode] + ' / ' : '' }}{{ group }}
      <code>{{ field.key }}</code>
      <span>{{ hint(field, value) }}</span>
      <p>{{ field.help }}</p>
    </article>
    <button
      v-if="limit < rows.length"
      @click="limit += 40"
    >
      再显示 {{ Math.min(rows.length - limit, 40) }} 项
    </button>
  </div>
</template>
<style scoped>
.lookup {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border-bottom: 1px solid var(--vp-c-divider);
}
.lookup input[type='search'] {
  flex: 1;
  min-width: 0;
  background: var(--vp-c-bg-soft);
  border-radius: 6px;
  padding: 6px 9px;
}
.lookup label {
  display: flex;
  align-items: center;
  gap: 5px;
}
.results {
  overflow: auto;
  flex: 1;
  padding: 0 16px 16px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}
article {
  padding: 13px 0;
  border-bottom: 1px solid var(--vp-c-divider);
  overflow-wrap: anywhere;
}
article button {
  float: right;
}
strong {
  color: var(--vp-c-text-1);
  font-size: 14px;
}
code {
  display: block;
  color: var(--vp-c-brand-1);
  margin: 5px 0;
}
p {
  margin: 4px 0 0;
}
span {
  font-size: 12px;
}
</style>
