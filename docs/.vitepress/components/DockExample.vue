<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'

import { useData, withBase } from 'vitepress'

const props = defineProps<{ demo: string; title: string; height?: number }>()
const url = computed(() => withBase(`/dock-preview/index.html?demo=${props.demo}`))
const { isDark } = useData()
const frame = ref<HTMLIFrameElement>()
const stage = ref<HTMLElement>()
const expanded = ref(false)
const version = ref(0)
const codeId = useId()
const width = ref(0)
// 正文较窄时保留分屏的操作空间，手机直接使用组件原生的紧凑模式。
const scale = computed(() => (width.value >= 560 ? Math.min(1, width.value / 850) : 1))
const height = computed(() => props.height ?? 460)
let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    width.value = entry?.contentRect.width ?? 0
  })
  if (stage.value) observer.observe(stage.value)
})
onBeforeUnmount(() => observer?.disconnect())
function syncTheme() {
  frame.value?.contentWindow?.postMessage(
    { type: 'dock-docs-theme', dark: isDark.value },
    location.origin,
  )
}
watch(isDark, syncTheme)
</script>

<template>
  <div class="dock-example">
    <div
      v-if="width && width < 560 && demo !== 'routes'"
      class="compact-note"
    >
      窄屏下用顶部下拉框切换面板。要练习分屏拖动，请加宽窗口或横屏单独运行。
    </div>
    <div
      ref="stage"
      class="stage"
      :style="{ height: Math.round(height * scale) + 'px' }"
    >
      <iframe
        :key="version"
        ref="frame"
        :title="title"
        loading="lazy"
        allowfullscreen
        :src="url"
        :style="{
          width: 100 / scale + '%',
          height: height + 'px',
          transform: 'scale(' + scale + ')',
        }"
        @load="syncTheme"
      />
    </div>
    <div class="bar">
      <button
        type="button"
        :aria-controls="codeId"
        :aria-expanded="expanded"
        @click="expanded = !expanded"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16" />
        </svg>
        {{ expanded ? '收起代码' : '查看代码' }}
      </button>
      <button
        type="button"
        title="重新加载当前示例，读取已保存的布局"
        @click="version++"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M3 4v6h6M3 10a9 9 0 1 1 1 7" />
        </svg>
        重新加载
      </button>
      <a
        :href="url"
        target="_blank"
        rel="noopener"
        title="在新标签页打开此示例"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M10 5H4v15h15v-6M13 3h8v8m0-8L10 14" />
        </svg>
        单独运行
      </a>
    </div>
    <div
      v-show="expanded"
      :id="codeId"
      class="source"
    >
      <slot />
    </div>
  </div>
</template>

<style scoped>
.dock-example {
  margin: 20px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  overflow: hidden;
}
.compact-note {
  padding: 8px 12px;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg-soft);
  font-size: 13px;
  line-height: 1.6;
}
.stage {
  overflow: hidden;
  background: var(--vp-c-bg-soft);
}
iframe {
  display: block;
  border: 0;
  max-width: none;
  transform-origin: top left;
}
.bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  padding: 6px;
  border-top: 1px solid var(--vp-c-divider);
}
.bar button,
.bar a {
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  gap: 5px;
  border-radius: 6px;
  font-size: 13px;
  line-height: 24px;
  color: var(--vp-c-text-2);
  text-decoration: none;
}
.bar button:first-child {
  color: var(--vp-c-brand-1);
  margin-right: auto;
}
.bar button:hover,
.bar a:hover,
.bar [aria-expanded='true'] {
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-brand-1);
}
svg {
  width: 16px;
  height: 16px;
  stroke-width: 1.8;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.source {
  border-top: 1px solid var(--vp-c-divider);
}
.source :deep(div[class*='language-']),
.source :deep(.vp-code-group),
.source :deep(.vp-code-group .tabs) {
  margin: 0;
  border-radius: 0;
}
.source :deep(pre) {
  max-height: 470px;
}
@media (max-width: 420px) {
  .bar button,
  .bar a {
    padding-inline: 4px;
    font-size: 12px;
  }
}
</style>
