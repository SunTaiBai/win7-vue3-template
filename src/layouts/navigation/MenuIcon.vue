<!--
  解析菜单图标名称并渲染图标。
  @author SGJ
-->
<script setup lang="ts">
import AppIcon from '@/components/icons/AppIcon.vue'
defineProps<{
  /** 菜单配置中的图标名称。 */
  name: string
}>()
</script>
<template>
  <AppIcon
    v-if="name.startsWith('ion:') || name.startsWith('custom:')"
    :name="name"
    size="var(--icon-size,16px)"
  />
  <template v-else>{{ name }}</template>
</template>
