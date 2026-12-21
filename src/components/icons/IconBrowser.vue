<!--
  图标网站和表单弹窗共用的离线检索与虚拟列表。
  @author SGJ
-->
<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import { computed, onMounted, ref, shallowRef } from 'vue'

import { NButton, NEmpty, NInput, NSelect, NSpin, NVirtualList } from 'naive-ui'

import AppIcon from './AppIcon.vue'
import { iconSets } from './names'
import { createIconIndex, searchIcons } from './search'

import type { IconEntry } from './search'

const props = defineProps<{
  value?: string
  gallery?: boolean
}>()
defineEmits<{ select: [name: string] }>()
const query = defineModel<string>('query', { default: '' })
const host = ref<HTMLElement>()
const { width } = useElementSize(host)
const library = ref('all')
const style = ref('all')
const entries = shallowRef<IconEntry[]>([])
const references = shallowRef(new Set<string>())
const loading = ref(true)
const failed = ref(false)

const styles = [
  { value: 'all', label: '全部样式' },
  { value: 'outline', label: '线框' },
  { value: 'sharp', label: '锐角' },
  { value: 'filled', label: '填充' },
  { value: 'logo', label: '品牌' },
]
function styleOf({ slug, prefix }: IconEntry) {
  if (/^(logo|brand)-/.test(slug)) {
    return 'logo'
  }
  if (slug.endsWith('-sharp')) {
    return 'sharp'
  }
  if (
    /-outlined?$|-regular$/.test(slug) ||
    prefix === 'tabler' ||
    prefix === 'lucide' ||
    prefix === 'base'
  ) {
    return 'outline'
  }
  return 'filled'
}

const tabs = computed<[string, string][]>(() => {
  const available = new Set<string>(entries.value.map((icon) => icon.prefix))
  const sets = Object.entries(iconSets).filter(
    ([prefix]) => available.has(prefix) || (props.gallery && prefix === 'custom'),
  )
  if (props.gallery && import.meta.env.DEV && entries.value.length) {
    sets.push(['used', '已引用'])
  }
  return [['all', '全部'], ...sets]
})
const filtered = computed(() => {
  if (library.value === 'all' && style.value === 'all') {
    return entries.value
  }
  return entries.value.filter(
    (icon) =>
      (library.value === 'all' ||
        icon.prefix === library.value ||
        (library.value === 'used' && references.value.has(icon.name))) &&
      (style.value === 'all' || style.value === styleOf(icon)),
  )
})
const results = computed(() => searchIcons(filtered.value, query.value))
const columns = computed(() =>
  props.gallery
    ? Math.max(1, Math.min(5, Math.floor(width.value / 334)))
    : Math.max(1, Math.floor(width.value / 205)),
)
const rowHeight = computed(() => (props.gallery ? (width.value < 668 ? 92 : 100) : 68))
const rows = computed(() => {
  const list = []
  const items = results.value
  const count = columns.value
  for (let i = 0; i < items.length; i += count) {
    list.push({ key: i, icons: items.slice(i, i + count) })
  }
  return list
})

async function readNames(file: string): Promise<string[]> {
  const response = await fetch(`${import.meta.env.BASE_URL}icon-library/${file}.json`)
  if (!response.ok) {
    throw new Error('无法读取本地图标索引')
  }
  const names: unknown = await response.json()
  if (!Array.isArray(names) || !names.every((n) => typeof n === 'string')) {
    throw new Error('图标索引格式错误')
  }
  return names
}

async function load() {
  loading.value = true
  failed.value = false
  try {
    if (import.meta.env.DEV && library.value === 'used') {
      references.value = new Set(await readNames('references'))
    } else {
      entries.value = createIconIndex(await readNames('index'))
    }
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
onMounted(load)

function selectLibrary(key: string, event: MouseEvent) {
  library.value = key
  const button = event.currentTarget as HTMLButtonElement
  button.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  if (key === 'used' || failed.value) {
    void load()
  }
}
</script>
<template>
  <section
    ref="host"
    class="browser"
    :class="{ gallery }"
  >
    <slot
      name="header"
      :count="results.length"
    >
      <div class="filters">
        <NInput
          v-model:value="query"
          clearable
          placeholder="搜索图标，如 home、设置"
          :input-props="{ 'aria-label': '搜索图标' }"
        />
        <NSelect
          v-model:value="style"
          :options="styles"
          aria-label="图标样式"
          style="width: 116px; flex: none"
        />
      </div>
    </slot>
    <nav
      class="libraries"
      aria-label="图标库"
    >
      <button
        v-for="[key, label] in tabs"
        :key="key"
        type="button"
        :aria-pressed="library === key"
        :title="key === 'used' ? '源码中的完整图标名（含开发示例）及后台清单' : undefined"
        @click="selectLibrary(key, $event)"
      >
        {{ label }}
      </button>
    </nav>
    <NSpin
      v-if="loading"
      class="placeholder"
    />
    <NEmpty
      v-else-if="failed"
      class="placeholder"
      description="无法读取本地图标索引"
    >
      <template #extra><NButton @click="load">重新加载</NButton></template>
    </NEmpty>
    <NEmpty
      v-else-if="!rows.length"
      class="placeholder"
      :description="
        library === 'custom' && !query
          ? '将 SVG 放入 tools/icons/custom 并重启开发服务'
          : '没有匹配的图标'
      "
    />
    <NVirtualList
      v-else
      :key="[query, library, style, columns].join(':')"
      :items="rows"
      :item-size="rowHeight"
      :padding-top="gallery ? rowHeight - 80 : 8"
      style="flex: 1; min-height: 0"
    >
      <template #default="{ item }">
        <div
          class="tiles"
          :style="{
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            height: rowHeight + 'px',
          }"
        >
          <div
            v-for="icon in item.icons"
            :key="icon.name"
            class="tile"
            :class="{ selected: value === icon.name }"
          >
            <AppIcon
              :name="icon.name"
              :size="gallery ? 40 : 28"
            />
            <div class="detail">
              <button
                class="choice"
                type="button"
                :title="icon.name"
                :aria-label="gallery ? '复制名称 ' + icon.name : icon.name"
                :aria-pressed="gallery ? undefined : value === icon.name"
                @click="$emit('select', icon.name)"
              >
                <span class="source">{{ icon.label }}</span>
                <span>{{ icon.title }}</span>
              </button>
              <div
                v-if="gallery"
                class="actions"
              >
                <slot
                  name="actions"
                  :icon="icon.name"
                />
              </div>
            </div>
          </div>
        </div>
      </template>
    </NVirtualList>
  </section>
</template>
<style scoped>
.browser {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.filters {
  display: flex;
  gap: 12px;
  margin-bottom: 10px;
}
.libraries {
  flex: none;
  display: flex;
  overflow-x: auto;
  background: rgb(var(--color-surface));
  border-bottom: 1px solid rgb(var(--color-divider));
  scrollbar-width: thin;
}
.libraries button {
  flex: none;
  height: 40px;
  padding: 0 13px;
  font-size: 14px;
  color: rgb(var(--color-secondary));
  border-bottom: 2px solid transparent;
}
.libraries button:first-child {
  margin-left: auto;
}
.libraries button:last-child {
  margin-right: auto;
}
.gallery .libraries button {
  padding: 0 clamp(12px, 1.05vw, 24px);
  font-size: 16px;
}
.libraries button:hover,
.libraries button[aria-pressed='true'] {
  color: rgb(var(--color-accent));
}
.libraries button[aria-pressed='true'] {
  border-bottom-color: currentColor;
  font-weight: 600;
}
.tiles {
  display: grid;
  align-items: start;
  gap: 8px;
  padding-right: 8px;
}
.gallery .tiles {
  gap: 20px;
  padding: 0 clamp(20px, 2.4vw, 64px);
}
.tile {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  height: 60px;
  padding: 0 12px;
  border-radius: var(--radius);
  background: rgb(var(--color-surface));
}
.gallery .tile {
  height: 80px;
  padding: 0 20px;
}
.tile.selected,
.browser:not(.gallery) .tile:hover {
  color: rgb(var(--color-accent));
  background: rgb(var(--color-hover));
}
.detail {
  flex: 1;
  min-width: 0;
}
.choice {
  display: block;
  text-align: left;
  width: 100%;
  line-height: 19px;
  font-size: 14px;
}
.gallery .choice {
  font-size: 16px;
  color: rgb(var(--color-secondary));
}
.choice::after {
  position: absolute;
  content: '';
  inset: 0;
  border-radius: var(--radius);
}
.choice:focus-visible {
  outline: 0;
}
.choice:focus-visible::after {
  outline: 2px solid rgb(var(--color-accent));
}
.choice span {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.source {
  font-size: 0.9em;
  color: rgb(var(--color-secondary) / 80%);
}
.actions {
  display: none;
  position: relative;
  gap: 14px;
  color: rgb(var(--color-accent));
  font-size: 14px;
  line-height: 24px;
}
.tile:hover .actions,
.tile:focus-within .actions {
  display: flex;
}
@media (hover: none) {
  .actions {
    display: flex;
  }
}
.placeholder {
  margin: auto;
}
@media (max-width: 900px) {
  .gallery .libraries button {
    font-size: 14px;
  }
  .gallery .tiles {
    padding: 0 12px;
    gap: 12px;
  }
  .gallery .tile {
    padding: 0 14px;
  }
  .actions {
    gap: 10px;
    font-size: 13px;
  }
}
</style>
