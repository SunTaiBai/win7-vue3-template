<!--
  按图层顺序绘制区域背景并处理缩放、旋转与镜像。
  @author SGJ
-->
<script setup lang="ts">
import { computed } from 'vue'

import { colorCss } from '@/core/theme/colorReference'

import { imageUrl } from '../art'
import { lengthCss } from '../config'
import { layerImage, paintLayers } from './paint'

import type { Background, Layer, Paint } from '../types'
/** 背景绘制所需的图层与镜像选项。 */
const props = defineProps<{
  /** 支持单层或按顺序叠加的多层背景。 */
  background?: Background
  /** 普通外观的颜色简写由容器绘制，图层由本组件绘制。 */
  paint?: Paint
  /** 反转水平翻转方向，用于右侧菜单。 */
  mirror?: boolean
  /** 图片层忽略自身底色以保留透明轮廓。 */
  transparentImage?: boolean
}>()
const layers = computed(() =>
  paintLayers(typeof props.paint === 'object' ? props.paint : props.background),
)
/** 把图层尺寸、位置和变换转换为居中定位的 CSS 样式。 */
function style(layer: Layer) {
  const scale = layer.scale ?? 1
  return {
    backgroundColor:
      props.transparentImage && layer.image
        ? undefined
        : layer.color && (colorCss(layer.color) ?? layer.color),
    backgroundImage: layerImage(layer, layer.image ? imageUrl(layer.image) : undefined),
    filter: layer.blur ? `blur(${layer.blur}px)` : undefined,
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
    v-if="layers.length"
    class="jsj-paint"
    :class="{ 'is-cropped': paint !== undefined }"
    aria-hidden="true"
  >
    <span
      v-for="(layer, index) in layers"
      :key="index"
      aria-hidden="true"
      class="jsj-layer"
      :class="{ 'jsj-menu-art': layer.image === 'industrial/menu.png' }"
      :style="style(layer)"
    />
  </span>
</template>
<style scoped>
.jsj-paint {
  display: contents;
}
.jsj-paint.is-cropped {
  display: block;
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: -1;
  pointer-events: none;
  overflow: hidden;
  border-radius: inherit;
}
.jsj-layer {
  position: absolute;
  left: 50%;
  top: 50%;
  pointer-events: none;
  z-index: -1;
}
</style>
