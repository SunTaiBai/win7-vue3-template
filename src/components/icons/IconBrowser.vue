<!--
  离线图标浏览器，按分类和关键词筛选并虚拟滚动展示。
  @author SGJ
-->
<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import { computed, onMounted, ref, shallowRef } from 'vue'

import { NButton, NEmpty, NInput, NSelect, NSpin, NVirtualList } from 'naive-ui'

import AppIcon from './AppIcon.vue'
defineProps<{
  /** 当前高亮的图标标识。 */
  value?: string
}>()
defineEmits<{
  /** 选中时返回带图标库前缀的名称。 */
  select: [name: string]
}>()
/** 用于测量可用宽度的列表容器。 */
const host = ref<HTMLElement>()
/** 容器宽度变化时重新计算列数。 */
const { width } = useElementSize(host)
/** 搜索关键词和分类筛选条件。 */
const query = ref(''),
  category = ref('all')
/** 离线索引中的图标名，不预加载图标内容。 */
const names = shallowRef<string[]>([])
/** 索引加载中和加载失败的状态。 */
const loading = ref(true),
  failed = ref(false)
/** 筛选器提供的图标分类。 */
const categories = [
  { value: 'all', label: '全部图标' },
  { value: 'outline', label: '线框' },
  { value: 'sharp', label: '锐角' },
  { value: 'filled', label: '填充' },
  { value: 'logo', label: '品牌' },
  { value: 'custom', label: '自定义' },
]
/** 将常见中文搜索词映射为英文名称。 */
const aliases: Record<string, string> = {
  首页: 'home',
  搜索: 'search',
  菜单: 'menu',
  设置: 'settings',
  用户: 'person',
  人员: 'people',
  邮件: 'mail',
  消息: 'chat',
  删除: 'trash',
  设备: 'desktop',
  图层: 'layers',
  列表: 'list',
  时间: 'time',
  文件: 'file',
  通知: 'notifications',
  编辑: 'pencil',
  添加: 'add',
  工具: 'construct',
  下载: 'download',
  上传: 'upload',
  日历: 'calendar',
  地图: 'map',
  定位: 'location',
  图片: 'image',
  关闭: 'close',
  刷新: 'refresh',
  返回: 'back',
  箭头: 'arrow',
  保存: 'save',
  复制: 'copy',
}
/** 按名称前缀或后缀识别图标分类。 */
function group(name: string) {
  if (name.startsWith('custom:')) return 'custom'
  // 分类前缀不是完整的图标名，避免被生产构建当作静态资源引用。
  if (/^ion:logo-/.test(name)) return 'logo'
  if (name.endsWith('-sharp')) return 'sharp'
  if (name.endsWith('-outline')) return 'outline'
  return 'filled'
}
/** 同时匹配分类与关键词的图标名。 */
const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  const needle = aliases[q] ?? q
  return names.value.filter(
    (name) => (category.value === 'all' || group(name) === category.value) && name.includes(needle),
  )
})
/** 当前容器每行可显示的图标数。 */
const columns = computed(() => Math.max(2, Math.floor(width.value / 119)))
/** 按列数切分的虚拟列表行。 */
const rows = computed(() => {
  const list = []
  for (let i = 0; i < results.value.length; i += columns.value)
    list.push({ key: i, names: results.value.slice(i, i + columns.value) })
  return list
})
/** 读取图标索引并维护加载和重试状态。 */
async function load() {
  loading.value = true
  failed.value = false
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}icon-library/index.json`)
    if (!response.ok) throw new Error()
    const list: unknown = await response.json()
    if (!Array.isArray(list) || !list.every((n) => typeof n === 'string')) throw new Error()
    names.value = list
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>
<template>
  <section
    ref="host"
    class="browser"
  >
    <div class="filters">
      <NInput
        v-model:value="query"
        clearable
        placeholder="搜索图标名称，如 home、设置"
        aria-label="搜索图标"
      />
      <NSelect
        v-model:value="category"
        :options="categories"
        aria-label="图标类型"
        style="width: 116px; flex: none"
      />
    </div>
    <div class="summary">
      <span>图标库</span>
      <span>{{ results.length }} / {{ names.length }}</span>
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
      description="没有匹配的图标"
    />
    <NVirtualList
      v-else
      :key="query + ':' + category + ':' + columns"
      :items="rows"
      :item-size="102"
      style="flex: 1; min-height: 0"
    >
      <template #default="{ item }">
        <div
          class="tiles"
          :style="{ gridTemplateColumns: 'repeat(' + columns + ',minmax(0,1fr))' }"
        >
          <NButton
            v-for="name in item.names"
            :key="name"
            :title="name"
            :aria-label="name"
            :aria-pressed="value === name"
            :type="value === name ? 'primary' : 'default'"
            :secondary="value === name"
            :quaternary="value !== name"
            @click="$emit('select', name)"
          >
            <AppIcon
              :name="name"
              :size="30"
            />
            <span class="caption">{{ name.split(':')[1] }}</span>
          </NButton>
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
.filters,
.summary {
  display: flex;
  gap: 12px;
  align-items: center;
}
.summary {
  justify-content: space-between;
  color: rgb(var(--color-secondary));
  font-size: 13px;
  padding: 14px 0 8px;
  border-bottom: 1px solid rgb(var(--color-default));
  margin-bottom: 8px;
}
.tiles {
  display: grid;
  gap: 6px;
  height: 102px;
  padding: 4px 10px 4px 0;
}
.tiles .n-button {
  height: 94px;
  padding: 4px;
  min-width: 0;
  border-radius: 9px;
}
.tiles :deep(.n-button__content) {
  flex-direction: column;
  gap: 10px;
  width: 100%;
}
.caption {
  font-size: 12px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  max-width: 100%;
  line-height: 18px;
}
.placeholder {
  margin: auto;
}
</style>
