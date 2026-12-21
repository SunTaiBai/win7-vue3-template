<script setup lang="ts">
import { computed, nextTick } from 'vue'

import { onContentUpdated, useData } from 'vitepress'
import DefaultTheme, { VPLink } from 'vitepress/theme'

import type { DocsTheme } from './types'

const { Layout } = DefaultTheme
const { page, theme } = useData<DocsTheme>()
const trail = computed(() => {
  const path = `/${page.value.relativePath.replace(/\.md$/, '')}`
  for (const group of theme.value.sidebar) {
    const current = group.items.find((item) => item.link === path)
    if (current) return { group, current }
  }
  return null
})

// 从搜索或顶栏进入靠后的章节时，让当前页面在独立滚动的目录中可见。
onContentUpdated(async () => {
  await nextTick()
  document.querySelector('.VPSidebarItem.is-active')?.scrollIntoView({ block: 'nearest' })
})
</script>

<template>
  <Layout>
    <template #layout-top>
      <!-- 同一组线性图标用于首页与侧栏，不依赖在线图标库。 -->
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style="position: absolute"
      >
        <symbol
          id="topic-start"
          viewBox="0 0 24 24"
        >
          <circle
            cx="12"
            cy="12"
            r="10"
          />
          <path d="m16.5 7.5-3 6-6 3 3-6z" />
        </symbol>
        <symbol
          id="topic-layout"
          viewBox="0 0 24 24"
        >
          <rect
            x="2"
            y="3"
            width="20"
            height="18"
            rx="2"
          />
          <path d="M2 9h20M15 9v12" />
        </symbol>
        <symbol
          id="topic-dock"
          viewBox="0 0 24 24"
        >
          <rect
            x="2"
            y="3"
            width="20"
            height="18"
            rx="2"
          />
          <path d="M10 3v18M10 12h12" />
        </symbol>
        <symbol
          id="topic-theme"
          viewBox="0 0 24 24"
        >
          <path
            d="M12 2a10 10 0 0 0 0 20c1.6 0 2.4-1.5 1.6-2.8C12 16.6 13.7 15 16 15h1.5C20.4 15 22 13.2 22 11c0-5-4.7-9-10-9Z"
          />
          <circle
            cx="6.5"
            cy="11"
            r=".75"
          />
          <circle
            cx="9.5"
            cy="7"
            r=".75"
          />
          <circle
            cx="14.5"
            cy="7"
            r=".75"
          />
          <circle
            cx="17.5"
            cy="10.5"
            r=".75"
          />
        </symbol>
        <symbol
          id="topic-api"
          viewBox="0 0 24 24"
        >
          <path d="m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16" />
        </symbol>
        <symbol
          id="topic-delivery"
          viewBox="0 0 24 24"
        >
          <path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10" />
        </symbol>
      </svg>
    </template>
    <template #doc-before>
      <nav
        v-if="trail"
        class="doc-trail"
        aria-label="面包屑"
      >
        <VPLink
          href="/"
          aria-label="首页"
        >
          <svg
            viewBox="0 0 24 24"
            class="topic-icon"
            aria-hidden="true"
          >
            <path d="m2 11 10-8 10 8M4.5 9v12H10v-7h4v7h5.5V9" />
          </svg>
        </VPLink>
        <span
          class="vpi-chevron-right"
          aria-hidden="true"
        />
        <span>{{ trail.group.title }}</span>
        <span
          class="vpi-chevron-right"
          aria-hidden="true"
        />
        <span aria-current="page">{{ trail.current.text }}</span>
      </nav>
    </template>
  </Layout>
</template>

<style src="./navigation.css"></style>
<style src="./guide.css"></style>
