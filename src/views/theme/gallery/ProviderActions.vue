<script setup lang="ts">
import {
  NButton,
  NSpace,
  useDialog,
  useLoadingBar,
  useMessage,
  useModal,
  useNotification,
} from 'naive-ui'
const message = useMessage(),
  notification = useNotification(),
  dialog = useDialog(),
  modal = useModal(),
  bar = useLoadingBar()
function start() {
  bar.start()
  setTimeout(() => bar.finish(), 1000)
}
</script>
<template>
  <NSpace>
    <NButton @click="message.success('操作成功')">消息</NButton>
    <NButton
      @click="notification.info({ title: '系统通知', content: '已完成同步', duration: 2500 })"
    >
      通知
    </NButton>
    <NButton @click="dialog.info({ title: '提示', content: '这是对话框' })">对话框</NButton>
    <NButton @click="modal.create({ preset: 'dialog', title: '模态框', content: '由提供器打开' })">
      模态框
    </NButton>
    <NButton @click="start">加载条</NButton>
  </NSpace>
</template>
