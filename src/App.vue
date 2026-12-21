<!--
  应用根组件，统一挂载页面提供器与路由视图。
  @author SGJ
-->
<script setup lang="ts">
import { RouterView } from 'vue-router'

import AppProvider from '@/core/providers/AppProvider.vue'
</script>
<template>
  <AppProvider><RouterView /></AppProvider>
</template>
