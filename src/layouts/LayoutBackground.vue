<!--
  按图层顺序绘制区域背景并处理缩放、旋转与镜像。
  @author SGJ
-->
<script setup lang="ts">
import { inject, type Ref } from 'vue'

import { imageUrl } from './art'
import { lengthCss } from './config'

import type { Background, Layer } from './types'
/** 背景绘制所需的图层与镜像选项。 */
const props = defineProps<{
  /** 支持单层或按顺序叠加的多层背景。 */
  background?: Background
  /** 反转水平翻转方向，用于右侧菜单。 */
  mirror?: boolean
  /** 图片层忽略自身底色以保留透明轮廓。 */
  transparentImage?: boolean
}>()
/** 从布局获取是否允许加载背景图片。 */
const images = inject<Ref<boolean> | undefined>('jsj-layout-images', undefined)
/** 把图层尺寸、位置和变换转换为居中定位的 CSS 样式。 */
function style(layer: Layer) {
  const scale = layer.scale ?? 1
  return {
    backgroundColor: props.transparentImage && layer.image ? undefined : layer.color,
    backgroundImage:
      images?.value !== false && layer.image
        ? `url(${JSON.stringify(imageUrl(layer.image))})`
        : undefined,
    backgroundSize: layer.size ?? '100% 100%',
    backgroundPosition: layer.position ?? 'center',
    backgroundRepeat: layer.repeat ?? 'no-repeat',
    width: lengthCss(layer.width) ?? '100%',
    height: lengthCss(layer.height) ?? '100%',
    opacity: layer.opacity,
    transform: `translate(-50%,-50%) translate(${lengthCss(layer.offsetX) ?? '0'},${lengthCss(layer.offsetY) ?? '0'}) rotate(${layer.rotate ?? 0}deg) scale(${Boolean(layer.flipX) !== Boolean(props.mirror) ? -scale : scale},${layer.flipY ? -scale : scale})`,
  }
}
</script>
<template>
  <span
    v-for="(layer, index) in Array.isArray(background)
      ? background
      : background
        ? [background]
        : []"
    :key="index"
    aria-hidden="true"
    class="jsj-layer"
    :class="{ 'jsj-menu-art': layer.image === 'industrial/menu.png' }"
    :style="style(layer)"
  />
</template>
<style scoped>
.jsj-layer {
  position: absolute;
  left: 50%;
  top: 50%;
  pointer-events: none;
  z-index: -1;
}
</style>
