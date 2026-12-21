<!--
  解析菜单图标名称并渲染图标。
  @author SGJ
-->
<script setup lang="ts">
import AppIcon from '@/components/icons/AppIcon.vue'
import { iconSetOf } from '@/components/icons/names'
defineProps<{
  /** 菜单配置中的图标名称。 */
  name: string
}>()
</script>
<template>
  <AppIcon
    v-if="iconSetOf(name)"
    :name="name"
    size="var(--icon-size,16px)"
  />
  <template v-else>{{ name }}</template>
</template>
