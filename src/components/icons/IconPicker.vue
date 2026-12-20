<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'

import { NButton, NInput, NInputGroup, NModal } from 'naive-ui'

import AppIcon from './AppIcon.vue'
const value = defineModel<string>('value', { default: '' })
const IconBrowser = defineAsyncComponent(() => import('./IconBrowser.vue'))
const visible = ref(false)
function pick(name: string) {
  value.value = name
  visible.value = false
}
</script>
<template>
  <NInputGroup>
    <NInput
      v-model:value="value"
      clearable
      placeholder="输入图标名或选择图标"
      aria-label="图标名称"
    >
      <template
        v-if="value"
        #prefix
      >
        <AppIcon
          :name="value"
          :size="18"
        />
      </template>
    </NInput>
    <NButton
      aria-label="选择图标"
      title="选择图标"
      @click="visible = true"
    >
      <template #icon>
        <AppIcon
          name="ion:grid-outline"
          :size="18"
        />
      </template>
    </NButton>
  </NInputGroup>
  <NModal
    v-model:show="visible"
    preset="card"
    title="选择图标"
    style="width: min(900px, 96vw)"
  >
    <div style="height: min(620px, 70vh)">
      <IconBrowser
        :value="value"
        @select="pick"
      />
    </div>
  </NModal>
</template>
