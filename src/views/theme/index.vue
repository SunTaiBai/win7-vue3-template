<!--
  主题实验室，联动偏好面板、项目预览和组件示例。
  @author SGJ
-->
<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import { RouterLink } from 'vue-router'

import ThemePanel from '@/components/ThemePanel.vue'
import { title } from '@/config/app'
import { BaseIcon, useTheme } from '@/core'

import ProjectPreview from './ProjectPreview.vue'
/** 独立文档预览没有工作台路由。 */
defineProps<{ embedded?: boolean }>()
/** 按需加载 Naive UI 组件示例库。 */
const NaiveGallery = defineAsyncComponent(() => import('./gallery/NaiveGallery.vue'))
/** 当前主题令牌与恢复默认操作。 */
const { tokens, resetTheme } = useTheme()
/** 构建时注入的应用版本。 */
const version = __APP_VERSION__
/** 是否切换到 Naive UI 原生组件示例。 */
const native = ref(false)
/** 实验室主工作区容器。 */
const workspace = ref<HTMLElement>()
/** 右侧可滚动的预览区域。 */
const preview = ref<HTMLElement>()
/** 切换预览时用于定位示例起点。 */
const samples = ref<HTMLElement>()

/** 切换示例来源，必要时把预览滚动回示例顶部。 */
function showGallery(useNaive: boolean) {
  native.value = useNaive
  // 从列表中途切换时，让新分组的搜索框和第一行示例回到可视区。
  if (preview.value && samples.value && preview.value.scrollTop > samples.value.offsetTop) {
    preview.value.scrollTop = samples.value.offsetTop
  }
}
</script>
<template>
  <div class="lab bg-background text-body text-foreground">
    <header class="border-b border-default bg-surface">
      <div class="wrap flex items-center justify-between space-x-2 py-3">
        <h1
          class="flex min-w-0 items-center space-x-3 text-base sm:text-xl"
          :title="version"
        >
          <RouterLink
            v-if="!embedded"
            to="/"
            class="back"
          >
            ← 工作台
          </RouterLink>
          <span class="truncate">{{ title }}</span>
        </h1>
        <button
          class="control flex shrink-0 items-center text-sm text-accent"
          @click="resetTheme"
        >
          <BaseIcon
            class="mr-2"
            name="reset"
          />
          恢复默认
        </button>
      </div>
      <nav
        class="wrap flex space-x-2 pb-2 text-sm md:hidden"
        aria-label="实验室快捷导航"
      >
        <button
          class="flex-1 rounded-control bg-hover py-1.5"
          @click="workspace?.scrollTo(0, 0)"
        >
          回到设置
        </button>
        <button
          class="flex-1 rounded-control bg-hover py-1.5"
          @click="preview?.scrollIntoView()"
        >
          查看预览
        </button>
      </nav>
    </header>
    <main
      ref="workspace"
      class="wrap grid min-h-0 gap-4 overflow-auto py-4 md:grid-cols-[minmax(330px,28%)_minmax(0,1fr)] md:grid-rows-1 md:overflow-hidden"
    >
      <ThemePanel />
      <div
        ref="preview"
        role="region"
        aria-label="主题预览"
        tabindex="0"
        class="preview grid min-h-0 min-w-0 grid-cols-1 content-start gap-4 md:overflow-auto"
      >
        <section class="rounded-lg border border-default bg-surface p-4">
          <h2>主色色阶</h2>
          <div class="mt-4 flex space-x-0.5 sm:space-x-1">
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
        <section
          id="preview"
          ref="samples"
          class="min-w-0 rounded-lg border border-default bg-surface p-4"
        >
          <div
            class="-mx-4 -mt-4 flex flex-wrap items-center justify-between gap-3 rounded-t-lg border-b border-default bg-surface px-4 py-3 md:sticky md:top-0 md:z-20"
          >
            <h2>组件预览</h2>
            <div class="flex space-x-1 rounded-control bg-hover p-1">
              <button
                v-for="(name, i) in ['自定义组件', 'Naive UI 组件']"
                :key="name"
                :aria-pressed="native === (i === 1)"
                class="rounded-control px-3 py-2 text-sm"
                :class="native === (i === 1) && 'bg-surface font-semibold text-accent shadow-sm'"
                @click="showGallery(i === 1)"
              >
                {{ name }}
              </button>
            </div>
          </div>
          <NaiveGallery v-if="native" />
          <div
            v-else
            class="mt-4"
          >
            <ProjectPreview />
          </div>
        </section>
      </div>
    </main>
  </div>
</template>
<style scoped>
.lab {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  height: 100vh;
  height: 100dvh;
}
.preview {
  position: relative;
  scroll-padding-top: 5rem;
  scroll-margin-top: 1rem;
}
.back {
  flex-shrink: 0;
  font-size: 14px;
  color: rgb(var(--color-accent));
  text-decoration: none;
  border-right: 1px solid rgb(var(--color-default));
  padding-right: 14px;
}
.wrap {
  width: 95%;
  max-width: 1410px;
  margin-left: auto;
  margin-right: auto;
}
@media (max-width: 767px) {
  .wrap {
    width: 93%;
  }
  main {
    grid-template-columns: minmax(0, 1fr);
    grid-auto-rows: max-content;
  }
}
</style>
