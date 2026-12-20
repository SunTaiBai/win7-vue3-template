<script setup lang="ts">
import { icons } from '@/assets/icons'
defineProps<{ name: keyof typeof icons }>()
</script>
<template>
  <svg
    width="1.2em"
    height="1.2em"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linejoin="round"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <path :d="icons[name]" />
  </svg>
</template>
