<!--
  为应用提供 Naive UI 主题、中文语言包与反馈组件。
  @author SGJ
-->
<script setup lang="ts">
import { computed } from 'vue'

import {
  darkTheme,
  dateZhCN,
  NConfigProvider,
  NDialogProvider,
  NGlobalStyle,
  NLoadingBarProvider,
  NMessageProvider,
  NNotificationProvider,
  zhCN,
} from 'naive-ui'

import { useTheme } from '@/core/composables/useTheme'
import { createNaiveTheme } from '@/core/theme/adapters/naive'
/** 当前主题令牌及实际明暗状态。 */
const { tokens, dark } = useTheme()
/** 随主题变化重新生成组件库覆盖值。 */
const overrides = computed(() => createNaiveTheme(tokens.value))
</script>
<template>
  <NConfigProvider
    :theme="dark ? darkTheme : null"
    :theme-overrides="overrides"
    :locale="zhCN"
    :date-locale="dateZhCN"
  >
    <NGlobalStyle />
    <NLoadingBarProvider>
      <NDialogProvider>
        <NNotificationProvider>
          <NMessageProvider><slot /></NMessageProvider>
        </NNotificationProvider>
      </NDialogProvider>
    </NLoadingBarProvider>
  </NConfigProvider>
</template>
