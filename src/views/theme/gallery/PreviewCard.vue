<script setup lang="ts">
import { inject } from 'vue'

import { type CardId, cards } from './catalog'

import type { ComputedRef } from 'vue'
const props = defineProps<{ id: CardId }>()
const card = cards[props.id]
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
