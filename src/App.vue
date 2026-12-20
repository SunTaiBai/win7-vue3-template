<script setup lang="ts">
import { RouterView } from 'vue-router'

import AppProvider from '@/core/providers/AppProvider.vue'
</script>
<template>
  <AppProvider><RouterView /></AppProvider>
</template>
