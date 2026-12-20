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

import BaseIcon from '@/components/base/BaseIcon.vue'
import ModeSwitch from '@/components/common/ModeSwitch.vue'
import { useTheme } from '@/composables/useTheme'
import { title } from '~/src/config/app'

import PreviewTable from './PreviewTable.vue'
import ThemePanel from './ThemePanel.vue'
const { tokens, resetTheme } = useTheme()
const vars = useThemeVars(),
  message = useMessage(),
  dialog = useDialog(),
  notification = useNotification()
const version = __APP_VERSION__
const menu = [
  { label: '基本信息', key: 'basic' },
  { label: '主题变量', key: 'tokens' },
  { label: '操作日志', key: 'log', disabled: true },
]
const alerts = {
  success: '操作成功：数据已保存。',
  info: '提示：这是一条信息提示。',
  warning: '警告：请注意相关配置。',
  error: '错误：操作失败，请重试。',
}
const visible = ref(false),
  tab = ref('basic')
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
  <div class="min-h-screen bg-background text-body text-foreground">
    <header class="border-b border-default bg-surface">
      <div class="wrap flex items-center justify-between py-3">
        <h1
          class="flex items-center gap-3 text-xl"
          :title="version"
        >
          <BaseIcon
            name="layers"
            class="text-primary"
          />
          {{ title }}
        </h1>
        <button
          class="control flex items-center gap-2 text-accent"
          @click="resetTheme"
        >
          <BaseIcon name="reset" />
          恢复默认
        </button>
      </div>
    </header>
    <main class="wrap grid gap-5 py-5 md:grid-cols-[minmax(288px,24%)_minmax(0,1fr)]">
      <ThemePanel />
      <div class="grid min-w-0 grid-cols-1 gap-5">
        <section class="rounded-lg border border-default bg-surface p-4">
          <h2>主色色阶</h2>
          <div class="mt-4 flex gap-0.5 sm:gap-1">
            <div
              v-for="(color, level) in tokens.scale"
              :key="level"
              class="min-w-0 flex-1 text-center text-xs"
              :title="color"
            >
              <div
                class="mb-2 h-14 rounded-control"
                :style="{ background: color }"
              />
              {{ level }}
            </div>
          </div>
        </section>
        <section class="min-w-0 rounded-lg border border-default bg-surface p-4">
          <div class="mb-4 flex items-center justify-between border-b border-default pb-3">
            <h2>组件预览</h2>
            <button
              class="control flex items-center gap-2 border border-primary px-3 text-accent hover:bg-primary/20"
              @click="visible = true"
            >
              <BaseIcon name="open" />
              打开弹窗
            </button>
          </div>
          <div class="mb-4 flex flex-wrap gap-2">
            <NButton
              type="primary"
              @click="message.success('操作成功')"
            >
              主要按钮
            </NButton>
            <NButton @click="showDialog">次要按钮</NButton>
            <NButton disabled>禁用按钮</NButton>
            <NPopover trigger="click">
              <template #trigger><NButton>浮层预览</NButton></template>
              <div
                class="grid gap-3"
                style="width: min(560px, 75vw)"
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
            :node-props="
              (option) => ({ class: option.key === tab ? 'bg-[var(--menu-active)]' : '' })
            "
            class="my-3 border-b border-default"
          />
          <div
            v-if="tab === 'basic'"
            class="flex flex-wrap gap-2"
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
            Naive UI {{ vars.primaryColor }} · 圆角 {{ vars.borderRadius }} · 字号
            {{ vars.fontSize }} · 高度 {{ vars.heightMedium }}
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
      </div>
    </main>
    <NModal
      v-model:show="visible"
      preset="card"
      title="组件预览"
      style="width: min(680px, 94vw)"
    >
      <div class="grid gap-4">
        <ModeSwitch />
        <PreviewTable />
      </div>
    </NModal>
  </div>
</template>
<style scoped>
.wrap {
  width: min(1410px, 95%);
  margin: auto;
}
@media (max-width: 767px) {
  .wrap {
    width: 93%;
  }
  main {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
