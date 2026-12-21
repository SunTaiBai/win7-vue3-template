<!--
  图标网站和表单弹窗共用的离线检索与虚拟列表。
  @author SGJ
-->
<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import { computed, onMounted, ref, shallowRef, watch } from 'vue'

import { NButton, NEmpty, NInput, NPopconfirm, NSelect, NSpin, NVirtualList } from 'naive-ui'

import AppIcon from './AppIcon.vue'
import { iconCollection } from './collection'
import FavoriteButton from './FavoriteButton.vue'
import { iconSets } from './names'
import { createIconIndex, searchIcons } from './search'

import type { IconEntry } from './search'

const props = defineProps<{
  value?: string
  gallery?: boolean
}>()
const emit = defineEmits<{ select: [name: string]; loaded: [entries: IconEntry[]] }>()
const query = defineModel<string>('query', { default: '' })
const { favorites, recent, groups, remember, clearRecent } = iconCollection
const group = ref<string | null>(null)
const groupOptions = computed(() => [
  { label: '未分组', value: '' },
  ...groups.value.map((value) => ({ label: value, value })),
])
watch(groups, (names) => {
  if (group.value && !names.includes(group.value)) {
    group.value = null
  }
})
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
    sets.unshift(['used', '已引用'])
  }
  return [['all', '全部'], ['favorites', '收藏'], ['recent', '最近使用'], ...sets]
})
// 只用当前索引解析本地记录，避免请求其他项目或构建中未发布的图标。
const byName = computed(() => new Map(entries.value.map((icon) => [icon.name, icon])))
const filtered = computed(() => {
  let list = entries.value
  if (library.value === 'favorites' || library.value === 'recent') {
    const saved = library.value === 'favorites'
    const names = saved ? [...favorites.value.keys()].reverse() : recent.value
    list = []
    for (const name of names) {
      const icon = byName.value.get(name)
      if (icon && (!saved || group.value === null || favorites.value.get(name) === group.value)) {
        list.push(icon)
      }
    }
  } else if (library.value === 'used') {
    list = list.filter((icon) => references.value.has(icon.name))
  } else if (library.value !== 'all') {
    list = list.filter((icon) => icon.prefix === library.value)
  }
  return style.value === 'all' ? list : list.filter((icon) => style.value === styleOf(icon))
})
const results = computed(() => searchIcons(filtered.value, query.value))
const empty = computed(() => {
  if (!query.value && style.value === 'all') {
    if (library.value === 'favorites') {
      return group.value === null ? '点击图标旁的星标即可收藏' : '此分组中没有图标'
    }
    if (library.value === 'recent') {
      return '选过或复制过的图标会出现在这里'
    }
    if (library.value === 'custom') {
      return '将 SVG 放入 tools/icons/custom 并重启开发服务'
    }
  }
  return '没有匹配的图标'
})
function choose(name: string) {
  if (!props.gallery) {
    remember(name)
  }
  emit('select', name)
}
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
      emit('loaded', entries.value)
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
    <div
      v-if="library === 'favorites' && groups.length"
      class="management"
    >
      <NSelect
        v-model:value="group"
        clearable
        size="small"
        style="width: 180px"
        placeholder="全部分组"
        :options="groupOptions"
        aria-label="收藏分组筛选"
      />
    </div>
    <div
      v-if="library === 'recent' && recent.length"
      class="management"
    >
      <NPopconfirm
        positive-text="清空"
        negative-text="取消"
        @positive-click="clearRecent"
      >
        <template #trigger><button type="button">清空最近使用</button></template>
        清空本浏览器的最近使用记录？收藏将保留。
      </NPopconfirm>
    </div>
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
      :description="empty"
    />
    <NVirtualList
      v-else
      :key="[query, library, group, style, columns].join(':')"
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
                :aria-label="gallery ? '查看详情 ' + icon.name : icon.name"
                :aria-haspopup="gallery ? 'dialog' : undefined"
                :aria-pressed="gallery ? undefined : value === icon.name"
                @click="choose(icon.name)"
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
            <FavoriteButton :name="icon.name" />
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
  padding: 0 clamp(10px, 0.85vw, 22px);
  font-size: 16px;
}
.libraries button:hover,
.libraries button[aria-pressed='true'] {
  color: rgb(var(--color-accent));
}
.management {
  display: flex;
  align-items: center;
  justify-content: center;
  padding-top: 10px;
  color: rgb(var(--color-accent));
}
.tile .favorite {
  position: absolute;
  right: 4px;
  top: 4px;
}
@media (hover: hover) {
  .tile:not(:hover):not(:focus-within) .favorite[aria-pressed='false'] {
    opacity: 0;
  }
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
  padding-right: 22px;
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
