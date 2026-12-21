<!--
  根据目录筛选结果展示单个组件示例卡片。
  @author SGJ
-->
<script setup lang="ts">
import { inject } from 'vue'

import { type CardId, cards } from './catalog'

import type { ComputedRef } from 'vue'
/** 示例卡片与目录的关联信息。 */
const props = defineProps<{
  /** 目录中唯一的卡片标识。 */
  id: CardId
}>()
/** 当前卡片在目录中的展示信息。 */
const card = cards[props.id]
/** 根据上层筛选结果判断是否渲染卡片。 */
const visible = inject<ComputedRef<string[]>>('visible-cards')
</script>
<template>
  <article
    v-if="visible?.includes(id)"
    :data-demo="id"
    class="min-w-0 rounded-lg border border-default p-4"
  >
    <h3 class="text-base font-semibold">{{ card.title }}</h3>
    <p class="mb-4 mt-1 break-words font-mono text-xs leading-5 text-secondary">{{ card.names }}</p>
    <div style="overflow-x: auto; padding: 4px"><slot /></div>
  </article>
</template>
