<!--
  按分类和关键词浏览 Naive UI 组件示例。
  @author SGJ
-->
<script setup lang="ts">
import { computed, defineAsyncComponent, provide, ref } from 'vue'

import { cards, categories, componentNames } from './catalog'
/** 按分类延迟加载组件样例。 */
const pages = {
  BasicSamples: defineAsyncComponent(() => import('./BasicSamples.vue')),
  FormSamples: defineAsyncComponent(() => import('./FormSamples.vue')),
  DataSamples: defineAsyncComponent(() => import('./DataSamples.vue')),
  LayoutSamples: defineAsyncComponent(() => import('./LayoutSamples.vue')),
  FeedbackSamples: defineAsyncComponent(() => import('./FeedbackSamples.vue')),
}
/** 无搜索词时展示的分类。 */
const category = ref<keyof typeof categories>('BasicSamples')
/** 按卡片标题或组件名检索的关键词。 */
const query = ref('')
/** 切换分类时清空跨分类搜索。 */
function selectCategory(id: keyof typeof categories) {
  category.value = id
  query.value = ''
}
/** 有关键词时跨分类匹配，否则仅展示所选分类。 */
const visible = computed(() =>
  Object.entries(cards).filter(([, card]) =>
    query.value.trim()
      ? `${card.title} ${card.names}`.toLowerCase().includes(query.value.trim().toLowerCase())
      : card.category === category.value,
  ),
)
provide(
  'visible-cards',
  computed(() => visible.value.map(([id]) => id)),
)
/** 当前结果涉及的分类，决定需要加载的示例组件。 */
const sections = computed(() => [...new Set(visible.value.map(([, card]) => card.category))])
</script>
<template>
  <div class="mt-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="font-semibold">Naive UI · {{ componentNames.length }} 个组件</h3>
      <input
        v-model="query"
        class="control w-full border border-default bg-surface px-3 text-sm sm:w-60"
        type="search"
        aria-label="搜索组件"
        placeholder="搜索名称，如 NSelect、表格"
      />
    </div>
    <div class="-mx-1 my-3 flex flex-wrap">
      <button
        v-for="(label, id) in categories"
        :key="id"
        :aria-pressed="category === id && !query"
        class="m-1 rounded-control px-3 py-1.5 text-sm"
        :class="category === id && !query ? 'bg-primary text-on-primary' : 'bg-hover'"
        @click="selectCategory(id)"
      >
        {{ label }}
      </button>
    </div>
    <div class="grid grid-cols-1 gap-3 xl:grid-cols-2">
      <component
        :is="pages[id]"
        v-for="id in sections"
        :key="id"
      />
    </div>
    <p
      v-if="!sections.length"
      class="p-6 text-center text-secondary"
    >
      没有匹配的组件
    </p>
  </div>
</template>
