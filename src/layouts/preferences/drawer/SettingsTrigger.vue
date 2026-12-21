<!--
  布局偏好面板的固定或悬浮入口。
  @author SGJ
-->
<script setup lang="ts">
defineProps<{
  /** 是否脱离顶栏以悬浮方式展示。 */
  floating?: boolean
  /** 抽屉展开状态，用于同步辅助功能标记。 */
  opened: boolean
}>()
</script>
<template>
  <button
    type="button"
    :class="{ 'lab-floating': floating }"
    title="偏好设置 (Alt + ,)"
    aria-label="偏好设置"
    :aria-expanded="opened"
  >
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path
        d="M10 2h4l.6 2.7 2.2 1.2 2.6-.8 2 3.5-2 1.9v3l2 1.9-2 3.5-2.6-.8-2.2 1.2L14 22h-4l-.6-2.7-2.2-1.2-2.6.8-2-3.5 2-1.9v-3l-2-1.9 2-3.5 2.6.8 2.2-1.2Z"
      />
      <circle
        cx="12"
        cy="12"
        r="3.3"
      />
    </svg>
  </button>
</template>
<style scoped>
button {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 7px;
  flex: none;
}
.jsj-standard button:not(.lab-floating) {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  transition: background-color 0.15s;
}
.jsj-standard button:not(.lab-floating) svg {
  width: 16px;
  height: 16px;
}
button:hover {
  background: rgb(var(--color-hover));
}
button.lab-floating {
  position: fixed;
  right: 0;
  top: 45%;
  width: 40px;
  height: 44px;
  z-index: 50;
  border-radius: 9px 0 0 9px;
  background: rgb(var(--color-primary));
  color: rgb(var(--color-on-primary));
  box-shadow: 0 3px 12px #06174526;
}
@media (max-width: 760px) {
  button.lab-floating {
    top: auto;
    bottom: calc(16px + env(safe-area-inset-bottom, 0px));
  }
}
</style>
