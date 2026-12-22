<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import type { CSSProperties } from 'vue'

const props = withDefaults(
  defineProps<{
    src: string
    title: string
    label: string
    lazy?: boolean
    frameStyle?: CSSProperties
    // 布局预览需要收到当前配置的 mounted 回执，其他示例在入口脚本中直接挂载。
    ready?: boolean
  }>(),
  { ready: undefined, frameStyle: undefined },
)

const emit = defineEmits<{ loaded: [] }>()
const container = ref<HTMLElement>()
const frame = ref<HTMLIFrameElement>()
const version = ref(0)
const loaded = ref(false)
const failed = ref(false)
const slow = ref(false)
const visible = ref(false)
const pending = computed(() => !(props.ready ?? loaded.value))
// 静态页面可以提前请求普通示例。布局预览要等宿主注册消息监听后再建立连接。
const active = ref(!props.lazy && props.ready === undefined)
let observer: IntersectionObserver | undefined

function checkLoaded() {
  const doc = frame.value?.contentDocument
  if (doc && (doc.URL === 'about:blank' || doc.readyState !== 'complete')) return
  if (!doc?.getElementById('app')) {
    failed.value = true
    return
  }
  if (props.ready !== undefined) return
  // iframe 的 load 在脚本加载失败时也会触发。由预览入口标记实际挂载成功。
  loaded.value = doc.documentElement.hasAttribute('data-preview-ready')
  failed.value = !loaded.value
  if (loaded.value) emit('loaded')
}

function reload() {
  loaded.value = false
  failed.value = false
  version.value++
}

onMounted(() => {
  if (active.value) checkLoaded()
  else if (!props.lazy) active.value = true
  // 长文中的懒加载示例滚动到可视区域后才开始计算等待时间。
  observer = new IntersectionObserver(([entry]) => {
    visible.value = !!entry?.isIntersecting
  })
  if (container.value) observer.observe(container.value)
})
onBeforeUnmount(() => observer?.disconnect())

// Chromium 72 忽略 iframe 的 loading 属性。快速滚过时跳过初始化，已操作的示例保留状态。
watch([visible, active], ([shown, mounted], _, cleanup) => {
  if (!props.lazy || !shown || mounted) return
  let timer: number
  function schedule() {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => (active.value = true), 120)
  }
  schedule()
  window.addEventListener('scroll', schedule, { passive: true })
  cleanup(() => {
    window.clearTimeout(timer)
    window.removeEventListener('scroll', schedule)
  })
})
watch([pending, visible, failed, version], ([waiting, shown, error], _, cleanup) => {
  slow.value = false
  if (!waiting || !shown || error) return
  const timer = setTimeout(() => (slow.value = true), 10000)
  cleanup(() => clearTimeout(timer))
})

defineExpose({ contentWindow: computed(() => frame.value?.contentWindow ?? null), reload })
</script>

<template>
  <div
    ref="container"
    class="preview-frame"
  >
    <iframe
      v-if="active"
      :key="version"
      ref="frame"
      :src="src"
      :title="title"
      :style="frameStyle"
      :aria-busy="pending"
      :tabindex="pending ? -1 : undefined"
      allowfullscreen
      @load="checkLoaded"
    />
    <div
      v-if="pending"
      class="preview-status"
      role="status"
    >
      <span
        v-if="!failed && visible"
        class="spinner"
        aria-hidden="true"
      />
      <span>{{ failed ? `${label}加载失败` : `正在加载${label}…` }}</span>
      <span
        v-if="slow"
        class="hint"
      >
        加载时间较长，可以继续等待或重新加载。
      </span>
      <button
        v-if="failed || slow"
        type="button"
        @click="reload"
      >
        重新加载
      </button>
    </div>
  </div>
</template>

<style scoped>
.preview-frame {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}
iframe {
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  border: 0;
  transform-origin: top left;
}
.preview-status {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 14px;
  line-height: 1.6;
}
.preview-status > * + * {
  margin-top: 10px;
}
.spinner {
  width: 28px;
  height: 28px;
  border: 3px solid var(--vp-c-divider);
  border-top-color: var(--vp-c-brand-1);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation: none;
  }
}
.hint {
  font-size: 13px;
}
.preview-status button {
  padding: 5px 14px;
  border-radius: 6px;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}
</style>
