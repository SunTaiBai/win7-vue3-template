<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import { RouterLink } from 'vue-router'

import ThemePanel from '@/components/ThemePanel.vue'
import { title } from '@/config/app'
import { BaseIcon, useTheme } from '@/core'

import ProjectPreview from './ProjectPreview.vue'
const NaiveGallery = defineAsyncComponent(() => import('./gallery/NaiveGallery.vue'))
const { tokens, resetTheme } = useTheme()
const version = __APP_VERSION__
const native = ref(false)
</script>
<template>
  <div class="min-h-screen bg-background text-body text-foreground">
    <header class="border-b border-default bg-surface">
      <div class="wrap flex items-center justify-between py-3">
        <h1
          class="flex items-center gap-3 text-xl"
          :title="version"
        >
          <RouterLink
            to="/"
            class="back"
          >
            ← 工作台
          </RouterLink>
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
    <main class="wrap grid gap-5 py-5 md:grid-cols-[minmax(330px,28%)_minmax(0,1fr)]">
      <ThemePanel class="editor" />
      <div class="grid min-w-0 grid-cols-1 content-start gap-5">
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
        <section
          id="preview"
          class="min-w-0 rounded-lg border border-default bg-surface p-4"
        >
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h2>组件预览</h2>
            <div class="flex gap-1 rounded-control bg-hover p-1">
              <button
                v-for="(name, i) in ['自定义组件', 'Naive UI 组件']"
                :key="name"
                :aria-pressed="native === (i === 1)"
                class="rounded-control px-3 py-2 text-sm"
                :class="native === (i === 1) && 'bg-surface font-semibold text-accent shadow-sm'"
                @click="native = i === 1"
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
@media (min-width: 768px) {
  .editor {
    position: sticky;
    top: 12px;
    max-height: calc(100vh - 24px);
    overflow: auto;
  }
}
.back {
  font-size: 14px;
  color: rgb(var(--color-accent));
  text-decoration: none;
  border-right: 1px solid rgb(var(--color-default));
  padding-right: 14px;
}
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
