<!--
  在项目常用交互场景中预览主题效果。
  @author SGJ
-->
<script setup lang="ts">
import { ref } from 'vue'

import {
  NAlert,
  NButton,
  NMenu,
  NModal,
  NPopover,
  useDialog,
  useMessage,
  useNotification,
  useThemeVars,
} from 'naive-ui'

import HelpTip from '@/components/HelpTip.vue'
import { BaseIcon, buttonTypes, ModeSwitch } from '@/core'

import PreviewTable from './components/PreviewTable.vue'

import type { ButtonType } from '@/core'

/** 组件主题变量与消息、对话框、通知服务。 */
const vars = useThemeVars(),
  message = useMessage(),
  dialog = useDialog(),
  notification = useNotification()

/** 预览菜单，包含禁用项。 */
const menu = [
  { label: '基本信息', key: 'basic' },
  { label: '主题变量', key: 'tokens' },
  { label: '操作日志', key: 'log', disabled: true },
]
/** 按反馈类型组织的示例文案。 */
const alerts = {
  success: '操作成功：数据已保存。',
  info: '提示：这是一条信息提示。',
  warning: '警告：请注意相关配置。',
  error: '错误：操作失败，请重试。',
}
/** 弹窗可见性及当前标签。 */
const visible = ref(false),
  tab = ref('basic')
/** 按钮类型和中文名称映射。 */
const buttonLabels: Record<ButtonType, string> = {
  default: '默认按钮',
  primary: '主要按钮',
  info: '信息按钮',
  success: '成功按钮',
  warning: '警告按钮',
  error: '错误按钮',
  tertiary: '次要按钮',
}
/** 按按钮类型触发对应的反馈示例。 */
function previewButton(type: ButtonType) {
  if (type === 'tertiary') {
    showDialog()
  } else if (type === 'primary') {
    message.success('操作成功')
  } else if (type === 'default') {
    message.info(buttonLabels.default)
  } else {
    message[type](buttonLabels[type])
  }
}
/** 打开用于检查对话框主题的示例。 */
function showDialog() {
  dialog.create({
    title: '主题预览',
    content: '确认当前主题效果？',
    positiveText: '确认',
    negativeText: '取消',
  })
}
</script>
<template>
  <section class="min-w-0">
    <div class="mb-4 flex items-center justify-between border-b border-default pb-3">
      <h3 class="flex items-center space-x-2 font-semibold">
        项目组件与交互
        <HelpTip
          label="项目组件"
          help="查看项目封装的图标、模式切换、实心渐变按钮、选项背景与表格选中行。"
        />
      </h3>
      <button
        class="control flex items-center border border-primary px-3 text-accent hover:bg-primary/20"
        @click="visible = true"
      >
        <BaseIcon
          class="mr-2"
          name="open"
        />
        打开弹窗
      </button>
    </div>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center space-x-3 text-accent">
        <span class="text-sm text-secondary">BaseIcon</span>
        <BaseIcon
          v-for="name in ['layers', 'reset', 'open', 'light', 'dark', 'system'] as const"
          :key="name"
          :name="name"
        />
      </div>
      <div class="min-w-0 grow sm:max-w-xs"><ModeSwitch /></div>
    </div>
    <div
      role="group"
      aria-label="实心按钮预览"
      class="-mx-1.5 -mt-1.5 mb-2.5 flex flex-wrap"
    >
      <div
        v-for="type in buttonTypes"
        :key="type"
        class="m-1.5 grid gap-1.5 text-center"
      >
        <NButton
          :type="type"
          @click="previewButton(type)"
        >
          {{ buttonLabels[type] }}
        </NButton>
        <span class="text-xs text-secondary">{{ type }}</span>
      </div>
    </div>
    <div class="mb-4 flex space-x-2">
      <NButton disabled>禁用按钮</NButton>
      <NPopover trigger="click">
        <template #trigger><NButton>浮层预览</NButton></template>
        <div
          class="grid gap-3"
          style="width: 75vw; max-width: 560px"
        >
          <ModeSwitch />
          <PreviewTable />
        </div>
      </NPopover>
    </div>
    <PreviewTable />
    <NMenu
      v-model:value="tab"
      mode="horizontal"
      :options="menu"
      :node-props="(option) => ({ class: option.key === tab ? 'bg-[var(--menu-active)]' : '' })"
      class="my-3 border-b border-default"
    />
    <div
      v-if="tab === 'basic'"
      class="flex space-x-2"
    >
      <button
        class="control bg-primary/20 px-3"
        @click="message.info('这是一条信息提示')"
      >
        消息
      </button>
      <button
        class="control bg-selected px-3"
        @click="showDialog"
      >
        对话框
      </button>
      <button
        class="control bg-hover px-3"
        @click="
          notification.create({
            title: '主题通知',
            content: vars.primaryColor,
            duration: 3000,
          })
        "
      >
        通知
      </button>
    </div>
    <p
      v-else
      class="bg-elevated p-2 text-secondary"
    >
      Naive UI {{ vars.primaryColor }} · 圆角 {{ vars.borderRadius }} · 字号 {{ vars.fontSize }} ·
      高度 {{ vars.heightMedium }}
      <span class="text-disabled">禁用</span>
    </p>
    <div class="mt-4 grid gap-2">
      <NAlert
        v-for="(label, type) in alerts"
        :key="type"
        :type="type"
        closable
      >
        <span
          :class="
            {
              success: 'text-success',
              warning: 'text-warning',
              info: 'text-info',
              error: 'text-error',
            }[type]
          "
        >
          {{ label }}
        </span>
      </NAlert>
    </div>
  </section>
  <NModal
    v-model:show="visible"
    preset="card"
    title="组件预览"
    style="width: 94vw; max-width: 680px"
  >
    <div class="grid gap-4">
      <ModeSwitch />
      <PreviewTable />
    </div>
  </NModal>
</template>
