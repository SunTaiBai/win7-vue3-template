<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'

import { useData, withBase } from 'vitepress'

import PreviewFrame from './PreviewFrame.vue'

const props = defineProps<{ demo: string; title: string; height?: number; minWidth?: number }>()
const url = computed(() => withBase(`/dock-preview/index.html?demo=${props.demo}`))
const { isDark } = useData()
const frame = ref<InstanceType<typeof PreviewFrame>>()
const stage = ref<HTMLElement>()
const expanded = ref(false)
const codeId = useId()
const source = ref<HTMLElement>()
const copyMessage = ref('')
let clearMessage: number | undefined

function resetCopy() {
  window.clearTimeout(clearMessage)
  copyMessage.value = ''
}

async function copySource() {
  const code =
    source.value?.querySelector('.active pre code') ?? source.value?.querySelector('pre code')
  if (!code) return
  resetCopy()
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
    await navigator.clipboard.writeText(code.textContent ?? '')
    copyMessage.value = '已复制'
  } catch {
    // 离线 HTTP 或剪贴板权限受限时，保留手动复制路径。
    const selection = window.getSelection()
    if (!selection) return
    const range = document.createRange()
    range.selectNodeContents(code)
    selection.removeAllRanges()
    selection.addRange(range)
    copyMessage.value = '已选中，请手动复制'
  }
  clearMessage = window.setTimeout(resetCopy, 3000)
}

async function toggleSource(event: MouseEvent) {
  expanded.value = !expanded.value
  resetCopy()
  const trigger = event.currentTarget as HTMLElement
  await nextTick()
  if (expanded.value && trigger.getBoundingClientRect().bottom > window.innerHeight - 240) {
    trigger.scrollIntoView({ block: 'start' })
    window.scrollBy(0, -110)
  }
}

const width = ref(0)
// 正文较窄时保留分屏的操作空间，手机直接使用组件原生的紧凑模式。
const scale = computed(() =>
  width.value >= 560 ? Math.min(1, width.value / (props.minWidth ?? 850)) : 1,
)
const height = computed(() => props.height ?? 460)
let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    width.value = entry?.contentRect.width ?? 0
  })
  if (stage.value) observer.observe(stage.value)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  resetCopy()
})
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
      <PreviewFrame
        ref="frame"
        :title="title"
        label="工作台示例"
        lazy
        :src="url"
        :frame-style="{
          width: 100 / scale + '%',
          height: height + 'px',
          transform: 'scale(' + scale + ')',
        }"
        @loaded="syncTheme"
      />
    </div>
    <div class="bar">
      <button
        type="button"
        :aria-controls="codeId"
        :aria-expanded="expanded"
        @click="toggleSource"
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
        v-if="expanded"
        type="button"
        class="copy-source"
        title="复制当前文件的完整代码"
        aria-live="polite"
        @click="copySource"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <rect
            x="8"
            y="8"
            width="13"
            height="13"
            rx="2"
          />
          <path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1" />
        </svg>
        {{ copyMessage || '复制代码' }}
      </button>
      <button
        type="button"
        title="重新加载当前示例，读取已保存的布局"
        @click="frame?.reload()"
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
      ref="source"
      class="source"
      @change="resetCopy"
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
.bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  padding: 4px;
  border-top: 1px solid var(--vp-c-divider);
}
.bar button,
.bar a {
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  margin: 2px;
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
  margin-right: 5px;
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
.source :deep(.vp-code-group .tabs) {
  padding: 0 6px;
  flex-wrap: wrap;
  overflow: visible;
}
.source :deep(.tabs label) {
  padding: 0 9px;
  line-height: 38px;
  font-size: 13px;
}
.source :deep(.tabs input:focus + label) {
  outline: 1px solid var(--vp-c-brand-1);
  outline-offset: -3px;
}
/* 仅在示例内换行，始终由 pre 负责滚动，避免行号列与源文件各自滚动。 */
.source :deep(div[class*='language-'].line-numbers-mode) {
  padding-left: 0;
  overflow: visible;
}
.source :deep(.line-numbers-wrapper),
.source :deep(.lang),
.source :deep(button.copy) {
  display: none;
}
.source :deep(div[class*='language-'] pre) {
  max-height: 440px;
  overflow: auto;
  padding: 16px 0;
}
.source :deep(pre code) {
  display: block;
  min-width: 0;
  padding: 0 16px;
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: break-word;
}
@media (max-width: 510px) {
  .bar .copy-source {
    order: 1;
    margin-left: auto;
  }
  .bar svg {
    display: none;
  }
  .source :deep(.tabs label) {
    font-size: 12px;
    line-height: 34px;
    padding: 0 6px;
  }
}
@media (max-width: 420px) {
  .bar button,
  .bar a {
    padding-inline: 4px;
    font-size: 12px;
  }
}
</style>
