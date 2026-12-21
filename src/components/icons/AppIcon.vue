<!--
  用本地 SVG 遮罩渲染单色图标。
  @author SGJ
-->
<script
  setup
  lang="ts"
  generic="const N extends string = IconName, const F extends string = IconName"
>
import { computed, ref, watch } from 'vue'

import { iconFile, iconSetOf } from './names'

import type { IconInput, IconName } from './index'

const props = defineProps<{
  name: IconInput<N>
  /** 数字按像素处理，字符串支持 CSS 长度，默认随字号。 */
  size?: number | string
  /** 项目语义色或 CSS 颜色，默认继承文字颜色。 */
  color?: string
  /** 顺时针旋转角度。 */
  rotate?: number
  flip?: 'horizontal' | 'vertical' | 'both'
  spin?: boolean
  title?: string
  /** 动态名称无效或对应文件加载失败时使用。 */
  fallback?: IconInput<F>
}>()

const width = computed(() =>
  typeof props.size === 'number' ? `${props.size}px` : (props.size ?? '1em'),
)
const color = computed(() => {
  const value = props.color
  if (value && /^(primary|accent|success|warning|error|info|secondary|foreground)$/.test(value)) {
    return `rgb(var(--color-${value}))`
  }
  return value
})
const transform = computed(() => {
  const { flip, rotate, spin } = props
  if (!rotate && !flip && !spin) {
    return undefined
  }
  const x = flip === 'horizontal' || flip === 'both' ? -1 : 1
  const y = flip === 'vertical' || flip === 'both' ? -1 : 1
  return `rotate(${rotate ?? 0}deg) scale(${x}, ${y})`
})
function url(name?: string) {
  return name && iconSetOf(name)
    ? `${import.meta.env.BASE_URL}icon-library/${iconFile(name)}`
    : undefined
}
const primary = computed(() => url(props.name))
const fallback = computed(() => url(props.fallback))
const failed = ref(false)
// CSS 遮罩没有 error 事件。仅在显式提供备用图标时监听主图加载结果。
watch(
  [primary, fallback],
  ([src, backup], _, onCleanup) => {
    failed.value = false
    if (!src || !backup || src === backup || typeof Image === 'undefined') {
      return
    }
    const probe = new Image()
    probe.onerror = () => {
      failed.value = true
    }
    onCleanup(() => {
      probe.onerror = null
    })
    probe.src = src
  },
  { immediate: true },
)
const image = computed(() => {
  const src = !primary.value || failed.value ? fallback.value : primary.value
  return src ? `url("${src}")` : undefined
})
</script>
<template>
  <span
    v-if="image"
    :aria-hidden="title ? undefined : true"
    :aria-label="title"
    :role="title ? 'img' : undefined"
    :title="title"
    class="app-icon"
    :class="{ 'app-icon--spin': spin }"
    :style="{
      width,
      height: width,
      color,
      maskImage: image,
      WebkitMaskImage: image,
      '--app-icon-transform': transform,
    }"
  />
</template>
<style scoped>
.app-icon {
  display: inline-block;
  flex: none;
  vertical-align: -0.125em;
  background: currentColor;
  -webkit-mask: center/contain no-repeat;
  mask: center/contain no-repeat;
  transform: var(--app-icon-transform, none);
}
@media (prefers-reduced-motion: no-preference) {
  .app-icon--spin {
    animation: app-icon-spin 1.2s linear infinite;
  }
}
@keyframes app-icon-spin {
  from {
    transform: rotate(0deg) var(--app-icon-transform);
  }
  to {
    transform: rotate(360deg) var(--app-icon-transform);
  }
}
</style>
