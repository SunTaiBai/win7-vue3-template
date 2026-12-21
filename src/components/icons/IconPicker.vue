<!--
  图标名称输入与弹窗选择。
  @author SGJ
-->
<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'

import { NButton, NInput, NInputGroup, NModal } from 'naive-ui'

import AppIcon from './AppIcon.vue'
/** 与外部表单同步的图标名称。 */
const value = defineModel<string>('value', { default: '' })
/** 打开选择器时才加载浏览器组件。 */
const IconBrowser = defineAsyncComponent(() => import('./IconBrowser.vue'))
/** 图标选择弹窗是否打开。 */
const visible = ref(false)
/** 回填选中名称并关闭弹窗。 */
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
      :input-props="{ 'aria-label': '图标名称' }"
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
