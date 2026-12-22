<!--
  反馈与浮层组件主题示例。
  @author SGJ
-->
<script setup lang="ts">
import { ref } from 'vue'

import {
  NAlert,
  NButton,
  NConfigProvider,
  NDialog,
  NDialogProvider,
  NDivider,
  NDrawer,
  NDrawerContent,
  NEmpty,
  NLoadingBarProvider,
  NMessageProvider,
  NModal,
  NModalProvider,
  NNotificationProvider,
  NPopconfirm,
  NPopover,
  NPopselect,
  NResult,
  NSkeleton,
  NSpace,
  NSpin,
  NSwitch,
  NThemeEditor,
  NTooltip,
} from 'naive-ui'

import PreviewCard from './PreviewCard.vue'
import ProviderActions from './ProviderActions.vue'
import { options } from './samples'
/** 当前选项与弹窗、抽屉和编辑器的显示状态。 */
const area = ref('a'),
  modal = ref(false),
  drawer = ref(false),
  showEditor = ref(false)
/** 待展示的反馈类型。 */
const kinds = ['success', 'info', 'warning', 'error'] as const
/** 与反馈类型对应的示例标题。 */
const titles = { success: '成功', info: '提示', warning: '警告', error: '错误' }
</script>
<template>
  <PreviewCard id="alert">
    <NSpace vertical>
      <NAlert
        v-for="type in kinds"
        :key="type"
        :type="type"
        :title="titles[type]"
        closable
      >
        查看提示文字和图标颜色
      </NAlert>
    </NSpace>
  </PreviewCard>
  <PreviewCard id="result">
    <NResult
      status="success"
      title="提交成功"
      description="记录已更新"
    />
    <NDivider />
    <NEmpty description="暂无更多记录" />
  </PreviewCard>
  <PreviewCard id="spin">
    <NSpin>
      <NSkeleton
        text
        :repeat="3"
      />
      <NSkeleton
        text
        style="width: 60%"
      />
    </NSpin>
  </PreviewCard>
  <PreviewCard id="pop">
    <NSpace>
      <NTooltip>
        <template #trigger><NButton>提示</NButton></template>
        操作提示
      </NTooltip>
      <NPopover trigger="click">
        <template #trigger><NButton>气泡</NButton></template>
        区域详情
      </NPopover>
      <NPopselect
        v-model:value="area"
        :options="options"
        trigger="click"
      >
        <NButton>选择 {{ area }}</NButton>
      </NPopselect>
      <NPopconfirm>
        <template #trigger><NButton>确认</NButton></template>
        确认继续？
      </NPopconfirm>
    </NSpace>
  </PreviewCard>
  <PreviewCard id="dialog">
    <NDialog
      title="确认提交"
      content="请检查当前选项。"
      positive-text="确认"
      negative-text="取消"
      :closable="false"
      style="width: 100%"
    />
  </PreviewCard>
  <PreviewCard id="overlay">
    <NSpace>
      <NButton @click="modal = true">打开模态框</NButton>
      <NButton @click="drawer = true">打开抽屉</NButton>
    </NSpace>
    <NModal
      v-model:show="modal"
      preset="card"
      title="模态框示例"
      style="width: 90vw; max-width: 420px"
    >
      弹窗内容
    </NModal>
    <NDrawer
      v-model:show="drawer"
      width="90vw"
      style="max-width: 350px"
    >
      <NDrawerContent
        title="抽屉预览"
        closable
      >
        侧边详情
      </NDrawerContent>
    </NDrawer>
  </PreviewCard>
  <PreviewCard id="providers">
    <NConfigProvider>
      <p class="mb-3 text-sm text-secondary">
        全局样式 NGlobalStyle 由应用根节点统一挂载，切换模式可查看页面底色和文字。
      </p>
      <NLoadingBarProvider>
        <NNotificationProvider>
          <NMessageProvider>
            <NDialogProvider>
              <NModalProvider><ProviderActions /></NModalProvider>
            </NDialogProvider>
          </NMessageProvider>
        </NNotificationProvider>
      </NLoadingBarProvider>
    </NConfigProvider>
  </PreviewCard>
  <PreviewCard id="editor">
    <NSwitch v-model:value="showEditor" />
    显示官方编辑器入口
    <p class="mt-2 text-xs text-secondary">
      开启后点击右下角的魔杖。官方编辑器独立保存，仅作用于此示例。
    </p>
    <NThemeEditor v-if="showEditor"><NButton type="primary">官方预览</NButton></NThemeEditor>
  </PreviewCard>
</template>
