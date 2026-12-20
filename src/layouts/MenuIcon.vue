<script setup lang="ts">
import AppIcon from '@/components/icons/AppIcon.vue'
defineProps<{ name: string }>()
</script>
<template>
  <AppIcon
    v-if="name.startsWith('ion:') || name.startsWith('custom:')"
    :name="name"
    size="var(--icon-size,16px)"
  />
  <template v-else>{{ name }}</template>
</template>
