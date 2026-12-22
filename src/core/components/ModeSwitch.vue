<!--
  切换浅色、深色与跟随系统模式。
  @author SGJ
-->
<script setup lang="ts">
import { useTheme } from '@/core/composables/useTheme'
import { cn } from '@/core/utils/cn'

import BaseIcon from './BaseIcon.vue'
/** 当前外观偏好与模式切换入口。 */
const { preferences, setMode } = useTheme()
/** 可选外观模式及对应的展示信息。 */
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
          'control flex flex-1 items-center justify-center',
          preferences.mode === key &&
            'bg-primary text-on-primary hover:bg-primary-hover hover:text-on-hover active:bg-primary-pressed active:text-on-pressed',
        )
      "
      @click="setMode(key)"
    >
      <BaseIcon
        class="mr-1"
        :name="key"
      />
      {{ label }}
    </button>
  </div>
</template>
