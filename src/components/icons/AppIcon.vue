<!--
  按图标名称和尺寸渲染单个离线图标。
  @author SGJ
-->
<script setup lang="ts">
import { computed } from 'vue'
/** 单个图标的资源名与显示尺寸。 */
const props = defineProps<{
  /** 带 ion 或 custom 前缀的图标标识。 */
  name: string
  /** 数字按像素处理，字符串支持 CSS 长度，默认随字号。 */
  size?: number | string
}>()
/** 宽高共用的 CSS 长度。 */
const width = computed(() =>
  typeof props.size === 'number' ? `${props.size}px` : (props.size ?? '1em'),
)
/** 仅为合法名称生成相对部署根目录的 SVG 遮罩地址。 */
const image = computed(() =>
  /^(ion|custom):[a-z0-9-]+$/.test(props.name)
    ? `url("${import.meta.env.BASE_URL}icon-library/${props.name.replace(':', '/')}.svg")`
    : undefined,
)
</script>
<template>
  <span
    v-if="image"
    aria-hidden="true"
    class="app-icon"
    :style="{ width, height: width, maskImage: image, WebkitMaskImage: image }"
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
}
</style>
