<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { DockLayout } from '@/components/DockLayout'
import AppIcon from '@/components/icons/AppIcon.vue'
import { useTheme } from '@/core'

// “布局方案 → 导出 JSON”得到的文件可以直接替换这里的默认值。
import initial from './default-layout.json?raw'
import { panels } from './panels'

const { dark, setMode } = useTheme()
</script>
<template>
  <DockLayout
    context-menu
    class="lab-workspace"
    :initial-layout="initial"
    :panels="panels"
    storage-key="dock-lab"
    center-id="trend"
    auto-register-routes
    auto-save
  >
    <template #brand>
      <h1>
        <AppIcon name="ion:albums-outline" />
        拖拽布局实验室
      </h1>
    </template>
    <template #tools>
      <button
        class="dk-plain"
        :title="dark ? '切换浅色' : '切换深色'"
        @click="setMode(dark ? 'light' : 'dark')"
      >
        <AppIcon :name="dark ? 'ion:sunny-outline' : 'ion:moon-outline'" />
      </button>
      <RouterLink
        to="/"
        title="返回首页"
      >
        <AppIcon
          name="ion:home-outline"
          size="1.45em"
        />
      </RouterLink>
    </template>
    <template #status>
      <footer>
        <span>
          <AppIcon name="ion:information-circle-outline" />
          演示数据
        </span>
        <span>
          <AppIcon name="ion:move-outline" />
          拖动标题停靠，Alt 拖出悬浮，Shift 拖动组合悬浮窗，Esc 取消
        </span>
        <span>右键标签查看更多操作</span>
      </footer>
    </template>
  </DockLayout>
</template>
<style scoped>
.lab-workspace {
  height: 100vh;
  height: 100dvh;
}
@media (min-width: 1380px) and (min-height: 850px) {
  .lab-workspace {
    font-size: 1.13em;
    --dk-head: calc(var(--height) + 8px);
  }
}
.lab-workspace :deep(.demo-page) {
  display: grid;
  gap: 12px;
  padding: 12px;
  grid-template-columns: minmax(0, 1fr);
}
.lab-workspace :deep(.demo-page header) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
}
.lab-workspace :deep(.demo-page h1) {
  font-size: 1.2em;
}
h1,
footer,
footer span {
  display: flex;
  align-items: center;
  gap: 10px;
}
h1 {
  font-size: 1.4em;
  line-height: 1.4;
  padding-right: 20px;
  border-right: 1px solid var(--dk-line);
  white-space: nowrap;
}
h1 .app-icon {
  font-size: 1.42em;
  color: var(--dk-blue);
}
a {
  color: inherit;
  display: flex;
  padding: 4px;
}
a:hover {
  color: var(--dk-blue);
}
footer {
  background: var(--dk-paper);
  border-top: 1px solid var(--dk-line);
  padding: 7px 15px;
  font-size: 0.91em;
  color: var(--dk-muted);
  gap: 22px;
}
footer span:last-child {
  margin-left: auto;
}
footer span:first-child {
  border-right: 1px solid var(--dk-line);
  padding-right: 18px;
}
footer .app-icon {
  font-size: 1.3em;
}
@media (max-width: 900px) {
  footer span:last-child {
    display: none;
  }
}
@media (max-width: 650px) {
  h1 {
    font-size: 1.15em;
  }
  footer {
    font-size: 12px;
    padding: 4px;
  }
  footer span:first-child {
    display: none;
  }
}
</style>
