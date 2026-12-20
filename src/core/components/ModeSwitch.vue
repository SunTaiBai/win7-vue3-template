<script setup lang="ts">
import { useTheme } from '@/core/composables/useTheme'
import { cn } from '@/core/utils/cn'

import BaseIcon from './BaseIcon.vue'
const { preferences, setMode } = useTheme()
const modes = { light: '浅色', dark: '深色', system: '系统' }
</script>
<template>
  <div class="flex rounded-control border border-default bg-hover">
    <button
      v-for="(label, key) in modes"
      :key="key"
      :aria-pressed="preferences.mode === key"
      :class="
        cn(
          'control flex flex-1 items-center justify-center gap-1',
          preferences.mode === key &&
            'bg-primary text-on-primary hover:bg-primary-hover hover:text-on-hover active:bg-primary-pressed active:text-on-pressed',
        )
      "
      @click="setMode(key)"
    >
      <BaseIcon :name="key" />
      {{ label }}
    </button>
  </div>
</template>
