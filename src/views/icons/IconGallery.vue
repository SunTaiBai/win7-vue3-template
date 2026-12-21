<!--
  开发环境离线图库，复用项目主题，提供名称、SVG 与 Vue 代码复制。
  @author SGJ
-->
<script setup lang="ts">
import { useClipboard } from '@vueuse/core'
import { ref, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'

import { useMessage } from 'naive-ui'

import { iconCollection } from '@/components/icons/collection'
import IconBrowser from '@/components/icons/IconBrowser.vue'
import { iconFile } from '@/components/icons/names'
import BaseIcon from '@/core/components/BaseIcon.vue'
import { useTheme } from '@/core/composables/useTheme'

import { componentCode } from './details'
import IconAnalysis from './IconAnalysis.vue'
import IconDetails from './IconDetails.vue'

import type { IconOptions } from './details'
import type { IconEntry } from '@/components/icons/search'

const entries = shallowRef<IconEntry[]>([])
const analysis = ref<InstanceType<typeof IconAnalysis>>()
const details = ref<InstanceType<typeof IconDetails>>()
const query = ref('')
const { dark, setMode } = useTheme()
const message = useMessage()
const { copy } = useClipboard({ legacy: true })

async function copyIcon(
  name: string,
  type: '名称' | 'SVG' | '组件' = '名称',
  options?: IconOptions,
) {
  try {
    let content = name
    if (type === 'SVG') {
      const response = await fetch(`${import.meta.env.BASE_URL}icon-library/${iconFile(name)}`)
      if (!response.ok) {
        throw new Error('SVG 文件读取失败')
      }
      content = await response.text()
      if (!content.trim().startsWith('<svg ')) {
        throw new Error('未找到本地 SVG')
      }
    } else if (type === '组件') {
      content = componentCode(name, options)
    }
    await copy(content)
    iconCollection.remember(name)
    message.success(`已复制${type} · ${name}`)
  } catch {
    message.error(`无法复制${type}，请检查本地资源和剪贴板权限`)
  }
}
</script>
<template>
  <main class="gallery-page">
    <IconBrowser
      v-model:query="query"
      gallery
      @loaded="entries = $event"
      @select="details?.open($event)"
    >
      <template #header="{ count }">
        <header>
          <h1>JSJ Icons</h1>
          <input
            v-model="query"
            type="search"
            autocomplete="off"
            placeholder="搜索图标，如 alarm、设置"
            aria-label="搜索图标"
          />
          <div class="tools">
            <span aria-live="polite">{{ count.toLocaleString() }} 个图标</span>
            <button
              type="button"
              class="analyze"
              @click="analysis?.open()"
            >
              构建分析
            </button>
            <RouterLink to="/">项目导航</RouterLink>
            <button
              type="button"
              :aria-label="dark ? '切换浅色' : '切换深色'"
              :title="dark ? '切换浅色' : '切换深色'"
              @click="setMode(dark ? 'light' : 'dark')"
            >
              <BaseIcon :name="dark ? 'light' : 'dark'" />
            </button>
          </div>
        </header>
      </template>
      <template #actions="{ icon: name }">
        <button
          type="button"
          @click="copyIcon(name, 'SVG')"
        >
          复制 SVG
        </button>
        <button
          type="button"
          @click="copyIcon(name)"
        >
          复制名称
        </button>
        <button
          type="button"
          @click="copyIcon(name, '组件')"
        >
          复制组件
        </button>
      </template>
    </IconBrowser>
    <IconAnalysis
      ref="analysis"
      :total="entries.length"
    />
    <IconDetails
      ref="details"
      :entries="entries"
      @copy="copyIcon"
    />
  </main>
</template>
<style scoped>
.gallery-page {
  height: 100vh;
  height: 100dvh;
  background: rgb(var(--color-background));
}
header {
  display: grid;
  flex: none;
  grid-template-columns: 1fr clamp(360px, 34vw, 850px) 1fr;
  align-items: center;
  height: 76px;
  padding: 0 16px;
  gap: 16px;
  background: rgb(var(--color-surface));
  border-bottom: 1px solid rgb(var(--color-divider));
}
h1 {
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.8px;
}
input {
  width: 100%;
  height: 50px;
  border-radius: var(--radius);
  padding: 0 24px;
  background: rgb(var(--color-hover));
  color: rgb(var(--color-foreground));
  font-size: 18px;
}
input::placeholder {
  color: rgb(var(--color-secondary));
}
input:focus {
  outline: 2px solid rgb(var(--color-primary));
}
.tools {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: clamp(10px, 1.4vw, 24px);
  font-size: 16px;
  white-space: nowrap;
}
.tools span {
  font-size: 14px;
  color: rgb(var(--color-secondary));
}
.tools a {
  color: inherit;
  text-decoration: none;
}
.tools button:not(.analyze) {
  padding: 6px;
  font-size: 18px;
  border-radius: var(--radius);
}
.tools button:hover {
  background: rgb(var(--color-hover));
}
.tools a:hover,
button:hover {
  color: rgb(var(--color-accent));
  text-decoration: underline;
}
@media (max-width: 1100px) {
  header {
    height: auto;
    grid-template-columns: auto 1fr;
    padding: 8px 12px 12px;
    gap: 8px;
  }
  h1 {
    font-size: 22px;
  }
  .tools,
  .tools span {
    font-size: 13px;
  }
  input {
    grid-row: 2;
    grid-column: 1 / -1;
    height: 42px;
    padding: 0 14px;
    font-size: 16px;
  }
}
@media (max-width: 450px) {
  .tools span {
    display: none;
  }
}
</style>
